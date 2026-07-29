import { describe, expect, it } from "vitest";
import { recipeToOrderSnapshot } from "@/features/orders/snapshot";
import { createOrderCode } from "@/lib/orders/order-code";
import type { CartItem } from "@/types/cart";

const item: CartItem = {
  id: "item_1",
  productSlug: "original-fire",
  productName: "Original Fire",
  recipeName: "Lửa của Minh",
  ingredientSlugs: ["mat-ong"],
  ingredientNames: ["Mật ong"],
  spiceLevel: 4,
  sourLevel: 2,
  sweetLevel: 3,
  intensityLevel: 4,
  liquidColor: "#F6B73C",
  bottleCount: 6,
  quantity: 1,
  deliveryType: "ONCE",
  deliveryDate: "2026-08-02",
  unitPrice: 258000,
};

describe("order helpers", () => {
  it("tạo mã đơn nhất quán, dễ đọc", () => {
    expect(createOrderCode(new Date("2026-07-29T00:00:00.000Z"), 0)).toBe(
      "GS260729-0000",
    );
  });

  it("chuyển recipe thành snapshot độc lập", () => {
    const snapshot = recipeToOrderSnapshot(item);
    item.ingredientSlugs.push("bac-ha");
    expect(snapshot.ingredientSlugs).toEqual(["mat-ong"]);
    expect(snapshot).not.toHaveProperty("unitPrice");
  });
});
