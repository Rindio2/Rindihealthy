import { describe, expect, it } from "vitest";
import {
  calculateCartTotals,
  calculateRecipeUnitPrice,
  FREE_SHIPPING_THRESHOLD,
} from "../src/lib/pricing/index.js";

describe("pricing", () => {
  it("tính giá gói bằng số nguyên VNĐ", () => {
    expect(
      calculateRecipeUnitPrice({
        productSlug: "original-citrus",
        ingredientSlugs: [],
        bottleCount: 6,
        deliveryType: "ONCE",
      }),
    ).toBe(90000);
  });

  it("cộng giá nguyên liệu theo từng chai cho đơn giao một lần", () => {
    expect(
      calculateRecipeUnitPrice({
        productSlug: "golden-shot",
        ingredientSlugs: ["mat-ong", "bac-ha"],
        bottleCount: 7,
        deliveryType: "ONCE",
      }),
    ).toBe(105000);
  });

  it("áp dụng GINGER10 khi đủ điều kiện", () => {
    expect(
      calculateCartTotals([{ unitPrice: 320000, quantity: 1 }], "ginger10"),
    ).toEqual({
      subtotal: 320000,
      discount: 32000,
      shippingFee: 30000,
      total: 318000,
    });
  });

  it("miễn phí giao hàng theo ngưỡng", () => {
    const totals = calculateCartTotals([
      { unitPrice: FREE_SHIPPING_THRESHOLD, quantity: 1 },
    ]);
    expect(totals.shippingFee).toBe(0);
  });
});
