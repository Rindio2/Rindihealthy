import type { Metadata } from "next";
import { CustomerOrdersView } from "@/components/orders/CustomerOrdersView";

export const metadata: Metadata = {
  title: "Đơn hàng của tôi",
  description: "Kiểm tra tiến trình, lịch sử đơn hàng và quản lý các công thức ginger shot đã đặt tại GINGER SPARK.",
  robots: { index: false, follow: false },
};

export default function OrdersPage() {
  return (
    <main className="orders-page-shell">
      <CustomerOrdersView />
    </main>
  );
}
