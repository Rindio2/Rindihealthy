import type { CartItem, CartTotals } from "./cart";

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PREPARING"
  | "SHIPPING"
  | "COMPLETED"
  | "CANCELLED";

export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";

export type CheckoutData = {
  customerName: string;
  phone: string;
  email: string;
  line1: string;
  ward: string;
  district: string;
  province: string;
  note?: string;
  deliveryDate: string;
  paymentMethod: "COD" | "BANK_TRANSFER";
  discountCode?: string;
  userId?: string;
};

export type OrderRecord = {
  orderCode: string;
  userId?: string;
  customerName: string;
  email: string;
  phone: string;
  shippingAddressSnapshot: {
    line1: string;
    ward: string;
    district: string;
    province: string;
    note?: string;
  };
  items: CartItem[];
  totals: CartTotals;
  status: OrderStatus;
  paymentMethod: CheckoutData["paymentMethod"];
  paymentStatus: PaymentStatus;
  deliveryDate: string;
  createdAt: string;
  cancelReason?: string;
  cancelledAt?: string;
  editHistory?: Array<{ editedAt: string; note: string }>;
};
