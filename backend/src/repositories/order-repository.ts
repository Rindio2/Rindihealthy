import { usesMongoDb } from "../database/client.js";
import { MongoOrderRepository } from "./mongodb-order-repository.js";
import type { OrderRecord, OrderStatus, PaymentStatus } from "../types/order.js";

export type OrderListOptions = {
  query?: string;
  status?: OrderStatus;
  skip: number;
  take: number;
};

type OrderListPage = {
  orders: OrderRecord[];
  totalCount: number;
  filteredCount: number;
};

export interface OrderRepository {
  create(order: OrderRecord): Promise<OrderRecord>;
  findByCode(code: string): Promise<OrderRecord | null>;
  findByIdempotencyKey(key: string): Promise<OrderRecord | null>;
  findByUser(userId: string): Promise<OrderRecord[]>;
  list(): Promise<OrderRecord[]>;
  listPage(options: OrderListOptions): Promise<OrderListPage>;
  updateStatus(
    code: string,
    status: OrderStatus,
    paymentStatus?: PaymentStatus,
    expectedStatus?: OrderStatus,
    expectedPaymentStatus?: PaymentStatus,
  ): Promise<OrderRecord | null>;
  updateOrder(
    code: string,
    updates: Partial<OrderRecord>,
  ): Promise<OrderRecord | null>;
  cancelOrder(
    code: string,
    reason: string,
  ): Promise<OrderRecord | null>;
  delete(code: string): Promise<boolean>;
}

export class OrderUniqueConflictError extends Error {
  constructor() {
    super("Order unique constraint conflict");
    this.name = "OrderUniqueConflictError";
  }
}

const initialSeedOrders: OrderRecord[] = [
  {
    orderCode: "GS260815-99A1",
    userId: "usr_customer_demo",
    customerName: "Nguyễn Hoàng Nam",
    email: "khachhang@gmail.com",
    phone: "0912345678",
    shippingAddressSnapshot: {
      line1: "88 Pasteur, Phường Bến Nghé",
      ward: "Bến Nghé",
      district: "Quận 1",
      province: "TP. Hồ Chí Minh",
      note: "Giao trong giờ hành chính, gọi trước khi đến 15 phút.",
    },
    items: [
      {
        id: "item-seed-1",
        productSlug: "original-fire",
        productName: "Original Fire",
        recipeName: "Lửa Đắk Lắk Sáng Sớm",
        ingredientSlugs: ["mat-ong", "bac-ha"],
        ingredientNames: ["Mật ong", "Bạc hà"],
        spiceLevel: 4,
        sourLevel: 2,
        sweetLevel: 3,
        intensityLevel: 4,
        liquidColor: "#EE9B00",
        bottleCount: 14,
        quantity: 1,
        deliveryType: "ONCE",
        deliveryDate: "2026-08-18",
        unitPrice: 210000,
      },
    ],
    totals: {
      subtotal: 210000,
      discount: 21000,
      shippingFee: 30000,
      total: 219000,
    },
    status: "CONFIRMED",
    paymentMethod: "BANK_TRANSFER",
    paymentStatus: "PAID",
    deliveryDate: "2026-08-18",
    createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
  },
  {
    orderCode: "GS260815-77B2",
    userId: "usr_customer_seed_2",
    customerName: "Lê Thị Mai Anh",
    email: "maianh.le@outlook.com",
    phone: "0987654321",
    shippingAddressSnapshot: {
      line1: "Tòa nhà Landmark 81, 720A Điện Biên Phủ",
      ward: "Phường 22",
      district: "Quận Bình Thạnh",
      province: "TP. Hồ Chí Minh",
      note: "Gửi lễ tân sảnh L2 giúp mình.",
    },
    items: [
      {
        id: "item-seed-2",
        productSlug: "original-citrus",
        productName: "Original Citrus",
        recipeName: "Mai Anh Kick Start",
        ingredientSlugs: ["bac-ha"],
        ingredientNames: ["Bạc hà"],
        spiceLevel: 3,
        sourLevel: 4,
        sweetLevel: 2,
        intensityLevel: 3,
        liquidColor: "#F3D34A",
        bottleCount: 7,
        quantity: 2,
        deliveryType: "ONCE",
        deliveryDate: "2026-08-17",
        unitPrice: 105000,
      },
    ],
    totals: {
      subtotal: 210000,
      discount: 21000,
      shippingFee: 30000,
      total: 219000,
    },
    status: "PENDING",
    paymentMethod: "COD",
    paymentStatus: "PENDING",
    deliveryDate: "2026-08-17",
    createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
  },
  {
    orderCode: "GS260815-33C4",
    customerName: "Trần Minh Quang",
    email: "quang.tran@techcorp.vn",
    phone: "0903334455",
    shippingAddressSnapshot: {
      line1: "15 Lê Duẩn, Phường Bến Nghé",
      ward: "Bến Nghé",
      district: "Quận 1",
      province: "TP. Hồ Chí Minh",
      note: "Giao trước 10h sáng.",
    },
    items: [
      {
        id: "item-seed-3",
        productSlug: "golden-turmeric",
        productName: "Golden Turmeric",
        recipeName: "Nghệ Đậm Vị Gym",
        ingredientSlugs: ["nghe", "tieu-den"],
        ingredientNames: ["Nghệ", "Tiêu đen"],
        spiceLevel: 4,
        sourLevel: 2,
        sweetLevel: 2,
        intensityLevel: 5,
        liquidColor: "#E86A24",
        bottleCount: 30,
        quantity: 1,
        deliveryType: "ONCE",
        deliveryDate: "2026-08-19",
        unitPrice: 450000,
      },
    ],
    totals: {
      subtotal: 450000,
      discount: 45000,
      shippingFee: 0,
      total: 405000,
    },
    status: "SHIPPING",
    paymentMethod: "BANK_TRANSFER",
    paymentStatus: "PAID",
    deliveryDate: "2026-08-19",
    createdAt: new Date(Date.now() - 3600000 * 18).toISOString(),
  },
];

const globalOrders = globalThis as typeof globalThis & {
  __gingerSparkOrders?: Map<string, OrderRecord>;
};

if (!globalOrders.__gingerSparkOrders) {
  const store = new Map<string, OrderRecord>();
  if (!usesMongoDb) {
    initialSeedOrders.forEach((order) => store.set(order.orderCode, order));
  }
  globalOrders.__gingerSparkOrders = store;
}

const orderStore = globalOrders.__gingerSparkOrders;

class MemoryOrderRepository implements OrderRepository {
  async create(order: OrderRecord) {
    const hasDuplicateIdempotencyKey = order.idempotencyKey
      ? [...orderStore.values()].some(
          (existing) => existing.idempotencyKey === order.idempotencyKey,
        )
      : false;
    if (orderStore.has(order.orderCode) || hasDuplicateIdempotencyKey) {
      throw new OrderUniqueConflictError();
    }
    orderStore.set(order.orderCode, structuredClone(order));
    return structuredClone(order);
  }

  async findByCode(code: string) {
    const order = orderStore.get(code.trim().toUpperCase());
    return order ? structuredClone(order) : null;
  }

  async findByIdempotencyKey(key: string) {
    const order = [...orderStore.values()].find(
      (candidate) => candidate.idempotencyKey === key,
    );
    return order ? structuredClone(order) : null;
  }

  async findByUser(userId: string): Promise<OrderRecord[]> {
    return [...orderStore.values()]
      .filter((order) => order.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((order) => structuredClone(order));
  }

  async list() {
    return [...orderStore.values()].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    ).map((order) => structuredClone(order));
  }

  async listPage(options: OrderListOptions): Promise<OrderListPage> {
    const all = await this.list();
    const query = options.query?.trim().toLowerCase();
    const filtered = all.filter((order) => {
      if (options.status && order.status !== options.status) return false;
      if (!query) return true;
      return [
        order.orderCode,
        order.customerName,
        order.phone,
        order.email,
        order.shippingAddressSnapshot.line1,
        order.shippingAddressSnapshot.ward,
        order.shippingAddressSnapshot.district,
        order.shippingAddressSnapshot.province,
      ].join(" ").toLowerCase().includes(query);
    });
    return {
      orders: filtered.slice(options.skip, options.skip + options.take),
      totalCount: all.length,
      filteredCount: filtered.length,
    };
  }

  async updateStatus(
    code: string,
    status: OrderStatus,
    paymentStatus?: PaymentStatus,
    expectedStatus?: OrderStatus,
    expectedPaymentStatus?: PaymentStatus,
  ) {
    const order = orderStore.get(code);
    if (!order) return null;
    if (expectedStatus && order.status !== expectedStatus) return null;
    if (expectedPaymentStatus && order.paymentStatus !== expectedPaymentStatus) return null;
    order.status = status;
    if (status === "CANCELLED") {
      order.cancelReason ??= "Quản trị viên huỷ đơn";
      order.cancelledAt ??= new Date().toISOString();
    }
    if (paymentStatus) {
      order.paymentStatus = paymentStatus;
    }
    orderStore.set(code, structuredClone(order));
    return structuredClone(order);
  }

  async updateOrder(
    code: string,
    updates: Partial<OrderRecord>,
  ): Promise<OrderRecord | null> {
    const order = orderStore.get(code);
    if (!order) return null;

    const editNote = `Admin cập nhật thông tin lúc ${new Date().toLocaleString("vi-VN")}`;
    const editHistory = order.editHistory ?? [];
    editHistory.push({
      editedAt: new Date().toISOString(),
      note: editNote,
    });

    const merged: OrderRecord = {
      ...order,
      ...updates,
      orderCode: order.orderCode, // preserve orderCode
      createdAt: order.createdAt, // preserve createdAt
      editHistory,
    };

    orderStore.set(code, structuredClone(merged));
    return structuredClone(merged);
  }

  async cancelOrder(
    code: string,
    reason: string,
  ): Promise<OrderRecord | null> {
    const order = orderStore.get(code);
    if (!order) return null;

    order.status = "CANCELLED";
    order.cancelReason = reason;
    order.cancelledAt = new Date().toISOString();

    orderStore.set(code, structuredClone(order));
    return structuredClone(order);
  }

  async delete(code: string) {
    return orderStore.delete(code);
  }
}

export const orderRepository: OrderRepository = usesMongoDb
  ? new MongoOrderRepository()
  : new MemoryOrderRepository();
