import type { OrderRecord } from "@/types/order";

export interface EmailService {
  sendOrderConfirmation(order: OrderRecord): Promise<void>;
}

export class MockEmailService implements EmailService {
  async sendOrderConfirmation(order: OrderRecord) {
    void order.orderCode;
    return Promise.resolve();
  }
}
