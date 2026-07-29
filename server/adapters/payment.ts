import type { CheckoutData } from "@/types/order";

export type PaymentResult = {
  provider: "mock-cod" | "mock-bank";
  transactionCode: string;
  status: "PENDING";
};

export interface PaymentGateway {
  createPayment(
    orderCode: string,
    amount: number,
    method: CheckoutData["paymentMethod"],
  ): Promise<PaymentResult>;
}

export class MockPaymentGateway implements PaymentGateway {
  async createPayment(
    orderCode: string,
    _amount: number,
    method: CheckoutData["paymentMethod"],
  ): Promise<PaymentResult> {
    return {
      provider: method === "COD" ? "mock-cod" : "mock-bank",
      transactionCode: `${orderCode}-PAY`,
      status: "PENDING",
    };
  }
}
