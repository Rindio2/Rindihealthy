import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";

export const metadata: Metadata = {
  title: "Thanh toán | GINGER SPARK",
  description: "Hoàn tất đơn ginger shot cá nhân hóa của bạn.",
};

export default function CheckoutPage() {
  return <CheckoutForm />;
}
