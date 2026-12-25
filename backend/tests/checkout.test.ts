import { describe, expect, it } from "vitest";
import {
  checkoutSchema,
  getMinimumDeliveryDate,
} from "../src/lib/validation/checkout.js";

const validCheckout = {
  customerName: "Nguyễn Minh Anh",
  phone: "0901234567",
  email: "minhanh@example.com",
  line1: "12 Nguyễn Huệ",
  ward: "Bến Nghé",
  district: "Quận 1",
  province: "TP. Hồ Chí Minh",
  note: "",
  deliveryDate: new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10),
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

  it("tính ngày giao tối thiểu theo múi giờ Việt Nam", () => {
    expect(getMinimumDeliveryDate(new Date("2026-08-23T16:59:00.000Z"))).toBe(
      "2026-08-25",
    );
    expect(getMinimumDeliveryDate(new Date("2026-08-23T17:01:00.000Z"))).toBe(
      "2026-08-26",
    );
  });
});
