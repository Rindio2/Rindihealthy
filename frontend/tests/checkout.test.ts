import { describe, expect, it } from "vitest";
import { checkoutSchema } from "@/lib/validation/checkout";

const validCheckout = {
  customerName: "Nguyễn Minh Anh",
  phone: "0901234567",
  email: "minhanh@example.com",
  line1: "12 Nguyễn Huệ",
  ward: "Bến Nghé",
  district: "Quận 1",
  province: "TP. Hồ Chí Minh",
  note: "",
  deliveryDate: "2026-08-02",
  paymentMethod: "COD" as const,
};

describe("checkout validation", () => {
  it("chấp nhận dữ liệu checkout hợp lệ", () => {
    expect(checkoutSchema.safeParse(validCheckout).success).toBe(true);
  });

  it("từ chối số điện thoại và email sai", () => {
    const result = checkoutSchema.safeParse({
      ...validCheckout,
      phone: "123",
      email: "khong-phai-email",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.path[0])).toEqual(
        expect.arrayContaining(["phone", "email"]),
      );
    }
  });
});
