import { describe, expect, it } from "vitest";
import {
  calculateCartTotals,
  calculateRecipeUnitPrice,
  FREE_SHIPPING_THRESHOLD,
} from "@/lib/pricing";

describe("pricing", () => {
  it("tính giá gói bằng số nguyên VNĐ", () => {
    expect(
      calculateRecipeUnitPrice({
        productSlug: "original-fire",
        ingredientSlugs: [],
        bottleCount: 6,
        deliveryType: "ONCE",
      }),
    ).toBe(234000);
  });

  it("cộng nguyên liệu theo từng chai và giảm 8% gói định kỳ", () => {
    expect(
      calculateRecipeUnitPrice({
        productSlug: "lemon-kick",
        ingredientSlugs: ["mat-ong", "bac-ha"],
        bottleCount: 7,
        deliveryType: "SUBSCRIPTION",
      }),
    ).toBe(322000);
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
