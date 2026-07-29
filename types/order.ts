import type { CartItem, CartTotals } from "./cart";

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
};

export type OrderRecord = {
  orderCode: string;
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
  status: "PENDING" | "CONFIRMED";
  paymentMethod: CheckoutData["paymentMethod"];
  paymentStatus: "PENDING";
  deliveryDate: string;
  createdAt: string;
};
