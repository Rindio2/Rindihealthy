import type { Metadata } from "next";
import "../admin.css";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const metadata: Metadata = {
  title: "Đăng nhập quản trị",
  description: "Trang đăng nhập hệ thống quản trị đơn hàng GINGER SPARK.",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <main className="admin-login-wrapper">
      <AdminLoginForm />
    </main>
  );
}
