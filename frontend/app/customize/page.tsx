import type { Metadata } from "next";
import { Suspense } from "react";
import { CustomizerWizard } from "@/components/customizer/CustomizerWizard";

export const metadata: Metadata = {
  title: "Tạo công thức",
  description:
    "Chọn nền, chỉnh vị, thêm nguyên liệu và đặt tên riêng cho ginger shot của bạn.",
  alternates: { canonical: "/customize" },
};

export default function CustomizePage() {
  return (
    <Suspense fallback={<div className="page-loading">Đang mở phòng pha…</div>}>
      <CustomizerWizard />
    </Suspense>
  );
}
