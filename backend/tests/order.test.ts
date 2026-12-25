import { describe, expect, it } from "vitest";
import { createOrderCode } from "../src/lib/orders/order-code.js";
import type { CartItem } from "../src/types/cart.js";

function recipeToOrderSnapshot(item: CartItem) {
  return {
    recipeName: item.recipeName,
    productSlug: item.productSlug,
    ingredientSlugs: [...item.ingredientSlugs],
    spiceLevel: item.spiceLevel,
    sourLevel: item.sourLevel,
    sweetLevel: item.sweetLevel,
    intensityLevel: item.intensityLevel,
    liquidColor: item.liquidColor,
    bottleCount: item.bottleCount,
    deliveryType: item.deliveryType,
    deliveryDate: item.deliveryDate,
  };
}

const item: CartItem = {
  id: "item_1",
  productSlug: "original-citrus",
  productName: "Original Citrus",
  recipeName: "Lửa của Minh",
  ingredientSlugs: ["mat-ong"],
  ingredientNames: ["Mật ong"],
  spiceLevel: 4,
  sourLevel: 2,
  sweetLevel: 3,
  intensityLevel: 4,
  liquidColor: "#F59E0B",
  bottleCount: 6,
  quantity: 1,
  deliveryType: "ONCE",
  deliveryDate: "2026-08-02",
  unitPrice: 258000,
};

describe("order helpers", () => {
  it("tạo mã đơn nhất quán, dễ đọc", () => {
    expect(createOrderCode(new Date("2026-07-29T00:00:00.000Z"), 0)).toBe(
      "GS260729-00000000",
    );
  });

  it("chuyển recipe thành snapshot độc lập", () => {
    const snapshot = recipeToOrderSnapshot(item);
    item.ingredientSlugs.push("bac-ha");
    expect(snapshot.ingredientSlugs).toEqual(["mat-ong"]);
    expect(snapshot).not.toHaveProperty("unitPrice");
  });
});
