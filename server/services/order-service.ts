import { calculateCartTotals, repriceCartItem } from "@/lib/pricing";
import { createOrderCode } from "@/lib/orders/order-code";
import { MockEmailService } from "@/server/adapters/email";
import { MockPaymentGateway } from "@/server/adapters/payment";
import { orderRepository } from "@/server/repositories/order-repository";
import type { CartItem } from "@/types/cart";
import type { CheckoutData, OrderRecord } from "@/types/order";

const paymentGateway = new MockPaymentGateway();
const emailService = new MockEmailService();

export class OrderService {
  async createOrder(checkout: CheckoutData, untrustedItems: CartItem[]) {
    const items = untrustedItems.map(repriceCartItem);
    const totals = calculateCartTotals(items, checkout.discountCode);
    const orderCode = createOrderCode();

    await paymentGateway.createPayment(
      orderCode,
      totals.total,
      checkout.paymentMethod,
    );

    const order: OrderRecord = {
      orderCode,
      customerName: checkout.customerName,
      email: checkout.email,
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
      createdAt: new Date().toISOString(),
    };

    const savedOrder = await orderRepository.create(order);
    await emailService.sendOrderConfirmation(savedOrder);
    return savedOrder;
  }

  getOrder(code: string) {
    return orderRepository.findByCode(code);
  }
}

export const orderService = new OrderService();
