import { createHash, randomUUID } from "node:crypto";
import { MockEmailService } from "../adapters/email.js";
import { MockPaymentGateway } from "../adapters/payment.js";
import { HttpError } from "../lib/http/errors.js";
import { createOrderCode } from "../lib/orders/order-code.js";
import { getMinimumDeliveryDate } from "../lib/validation/checkout.js";
import { logError } from "../lib/logger.js";
import {
  OrderUniqueConflictError,
  orderRepository,
} from "../repositories/order-repository.js";
import type { CartItem } from "../types/cart.js";
import type { CheckoutData, OrderRecord, OrderStatus, PaymentStatus } from "../types/order.js";
import { pricingService } from "./pricing-service.js";

const paymentGateway = new MockPaymentGateway();
const emailService = new MockEmailService();

function createIdempotencyHash(checkout: CheckoutData, items: CartItem[]) {
  const canonicalRequest = {
    checkout: {
      customerName: checkout.customerName.trim(),
      phone: checkout.phone.trim(),
      email: checkout.email.trim().toLowerCase(),
      line1: checkout.line1.trim(),
      ward: checkout.ward.trim(),
      district: checkout.district.trim(),
      province: checkout.province.trim(),
      note: checkout.note?.trim() ?? null,
      deliveryDate: checkout.deliveryDate,
      paymentMethod: checkout.paymentMethod,
      discountCode: checkout.discountCode?.trim() ?? null,
      userId: checkout.userId ?? null,
    },
    items: items.map((item) => ({
      id: item.id,
      productSlug: item.productSlug,
      productName: item.productName,
      recipeName: item.recipeName,
      ingredientSlugs: item.ingredientSlugs,
      ingredientNames: item.ingredientNames,
      spiceLevel: item.spiceLevel,
      sourLevel: item.sourLevel,
      sweetLevel: item.sweetLevel,
      intensityLevel: item.intensityLevel,
      liquidColor: item.liquidColor,
      bottleCount: item.bottleCount,
      quantity: item.quantity,
      deliveryType: item.deliveryType,
      deliveryDate: item.deliveryDate,
      unitPrice: item.unitPrice,
    })),
  };
  return createHash("sha256")
    .update(JSON.stringify(canonicalRequest))
    .digest("hex");
}

function returnMatchingReplay(existing: OrderRecord, requestHash: string) {
  if (existing.idempotencyHash !== requestHash) {
    throw new HttpError(
      409,
      "Mã retry đã được dùng cho một nội dung đơn hàng khác.",
      "IDEMPOTENCY_CONFLICT",
    );
  }
  return existing;
}

const allowedStatusTransitions: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PREPARING", "CANCELLED"],
  PREPARING: ["SHIPPING", "CANCELLED"],
  SHIPPING: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

const allowedPaymentTransitions: Record<PaymentStatus, PaymentStatus[]> = {
  PENDING: ["PAID", "FAILED"],
  PAID: ["REFUNDED"],
  FAILED: ["PENDING"],
  REFUNDED: [],
};

class OrderService {
  async createOrder(
    checkout: CheckoutData,
    untrustedItems: CartItem[],
    idempotencyKey: string = randomUUID(),
    now: number | Date = Date.now(),
  ) {
    const idempotencyHash = createIdempotencyHash(checkout, untrustedItems);
    const existing = await orderRepository.findByIdempotencyKey(idempotencyKey);
    if (existing) return returnMatchingReplay(existing, idempotencyHash);
    if (checkout.deliveryDate < getMinimumDeliveryDate(now)) {
      throw new HttpError(
        400,
        "Ngày giao phải cách ngày đặt ít nhất 2 ngày.",
        "DELIVERY_DATE_TOO_SOON",
      );
    }

    const items = await Promise.all(
      untrustedItems.map(async (item) => ({
        ...(await pricingService.repriceCartItem(item)),
        deliveryDate: checkout.deliveryDate,
      })),
    );
    const totals = await pricingService.calculateTotals(items, checkout.discountCode);
    const candidate: OrderRecord = {
      orderCode: "",
      idempotencyKey,
      idempotencyHash,
      userId: checkout.userId,
      customerName: checkout.customerName,
      email: checkout.email.trim().toLowerCase(),
      phone: checkout.phone,
      shippingAddressSnapshot: {
        line1: checkout.line1,
        ward: checkout.ward,
        district: checkout.district,
        province: checkout.province,
        note: checkout.note,
      },
      items,
      totals,
      status: "PENDING",
      paymentMethod: checkout.paymentMethod,
      paymentStatus: "PENDING",
      deliveryDate: checkout.deliveryDate,
      createdAt: "",
    };

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const orderCode = createOrderCode();
      const order: OrderRecord = {
        ...candidate,
        orderCode,
        createdAt: new Date().toISOString(),
      };

      try {
        const savedOrder = await orderRepository.create(order);
        await paymentGateway.createPayment(
          orderCode,
          totals.total,
          checkout.paymentMethod,
        );
        void emailService.sendOrderConfirmation(savedOrder).catch((error) => {
          logError("order_confirmation_email_failed", error, { orderCode });
        });
        return savedOrder;
      } catch (error) {
        if (!(error instanceof OrderUniqueConflictError)) throw error;
        const replay = await orderRepository.findByIdempotencyKey(idempotencyKey);
        if (replay) return returnMatchingReplay(replay, idempotencyHash);
        if (attempt === 2) throw error;
      }
    }

    throw new HttpError(503, "Không thể tạo mã đơn hàng. Vui lòng thử lại.");
  }

  getOrder(code: string) {
    return orderRepository.findByCode(code);
  }

  listOrders() {
    return orderRepository.list();
  }

  listOrdersPage(options: Parameters<typeof orderRepository.listPage>[0]) {
    return orderRepository.listPage(options);
  }

  listUserOrders(userId: string) {
    return orderRepository.findByUser(userId);
  }

  async updateOrderStatus(
    code: string,
    status: OrderStatus,
    paymentStatus?: PaymentStatus,
  ) {
    const order = await orderRepository.findByCode(code);
    if (!order) return null;
    if (status !== order.status && !allowedStatusTransitions[order.status].includes(status)) {
      throw new HttpError(409, `Không thể chuyển trạng thái từ ${order.status} sang ${status}.`);
    }
    if (
      paymentStatus &&
      paymentStatus !== order.paymentStatus &&
      !allowedPaymentTransitions[order.paymentStatus].includes(paymentStatus)
    ) {
      throw new HttpError(
        409,
        `Không thể chuyển trạng thái thanh toán từ ${order.paymentStatus} sang ${paymentStatus}.`,
      );
    }
    const updated = await orderRepository.updateStatus(
      code,
      status,
      paymentStatus,
      order.status,
      order.paymentStatus,
    );
    if (!updated) throw new HttpError(409, "Trạng thái đơn vừa thay đổi. Vui lòng tải lại.");
    return updated;
  }

  updateOrder(code: string, updates: Partial<OrderRecord>) {
    return orderRepository.updateOrder(code, updates);
  }

  async cancelOrder(code: string, reason: string) {
    const order = await orderRepository.findByCode(code);
    if (!order) return null;
    if (order.status !== "PENDING" && order.status !== "CONFIRMED") {
      throw new HttpError(
        409,
        "Chỉ có thể huỷ đơn đang chờ xử lý hoặc đã xác nhận.",
      );
    }
    const cancelled = await orderRepository.cancelOrder(code, reason);
    if (!cancelled) {
      throw new HttpError(409, "Trạng thái đơn vừa thay đổi. Vui lòng tải lại.");
    }
    return cancelled;
  }

  async deleteOrder(code: string) {
    const order = await orderRepository.findByCode(code);
    if (!order) return false;
    if (order.status !== "CANCELLED") {
      throw new HttpError(409, "Chỉ có thể xoá vĩnh viễn đơn đã huỷ.");
    }
    return orderRepository.delete(code);
  }
}

export const orderService = new OrderService();
