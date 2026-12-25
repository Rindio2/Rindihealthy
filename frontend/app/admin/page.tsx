import type { Metadata } from "next";
import { redirect } from "next/navigation";
import "./admin.css";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { hasBackendAdminSession } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: "Quản lý GINGER SPARK",
  description: "Trang quản trị và theo dõi đơn hàng của khách hàng GINGER SPARK.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!(await hasBackendAdminSession())) {
    redirect("/admin/login");
  }

  return <AdminDashboard />;
}
