import type { Metadata } from "next";
import { OrderSuccessView } from "@/components/checkout/OrderSuccessView";

export const metadata: Metadata = {
  title: "Đặt hàng thành công | GINGER SPARK",
  robots: { index: false, follow: false },
};

export default async function OrderSuccessPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <OrderSuccessView code={code} />;
}
