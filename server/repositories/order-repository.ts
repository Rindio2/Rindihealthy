import type { OrderRecord } from "@/types/order";

export interface OrderRepository {
  create(order: OrderRecord): Promise<OrderRecord>;
  findByCode(code: string): Promise<OrderRecord | null>;
  list(): Promise<OrderRecord[]>;
}

const globalOrders = globalThis as typeof globalThis & {
  __gingerSparkOrders?: Map<string, OrderRecord>;
};

const orderStore =
  globalOrders.__gingerSparkOrders ?? new Map<string, OrderRecord>();
globalOrders.__gingerSparkOrders = orderStore;

export class DemoOrderRepository implements OrderRepository {
  async create(order: OrderRecord) {
    orderStore.set(order.orderCode, structuredClone(order));
    return order;
  }

  async findByCode(code: string) {
    return orderStore.get(code) ?? null;
  }

  async list() {
    return [...orderStore.values()].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
  }
}

export const orderRepository = new DemoOrderRepository();
