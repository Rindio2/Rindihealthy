import { describe, expect, it } from "vitest";
import {
  addCartItem,
  removeCartItem,
  updateCartItemQuantity,
} from "@/features/cart/cart-domain";
import type { CartItem } from "@/types/cart";

const item: CartItem = {
  id: "same",
  productSlug: "lemon-kick",
  productName: "Lemon Kick",
  recipeName: "Lemon Kick",
  ingredientSlugs: [],
  ingredientNames: [],
  spiceLevel: 3,
  sourLevel: 4,
  sweetLevel: 2,
  intensityLevel: 3,
  liquidColor: "#F3D34A",
  bottleCount: 6,
  quantity: 1,
  deliveryType: "ONCE",
  deliveryDate: "2026-08-02",
  unitPrice: 252000,
};

describe("cart domain", () => {
  it("thêm mới và gộp sản phẩm cùng id", () => {
    const once = addCartItem([], item);
    const twice = addCartItem(once, item);
    expect(twice).toHaveLength(1);
    expect(twice[0].quantity).toBe(2);
  });

  it("cập nhật và xóa số lượng", () => {
    expect(updateCartItemQuantity([item], item.id, 3)[0].quantity).toBe(3);
    expect(updateCartItemQuantity([item], item.id, 0)).toEqual([]);
    expect(removeCartItem([item], item.id)).toEqual([]);
  });
});
