import { afterEach, describe, expect, it } from "vitest";
import {
  getIngredientBySlug,
  getProductBySlug,
  ingredients,
  products,
  setCatalogIngredients,
  setCatalogProducts,
} from "@/data/catalog";

afterEach(() => {
  setCatalogProducts(products);
  setCatalogIngredients(ingredients);
});

describe("dynamic catalog", () => {
  it("không hồi sinh sản phẩm seed khi API trả danh sách rỗng", () => {
    setCatalogProducts([]);
    expect(getProductBySlug("original-fire")).toBeUndefined();
  });

  it("không hồi sinh nguyên liệu seed khi API trả danh sách rỗng", () => {
    setCatalogIngredients([]);
    expect(getIngredientBySlug("nghe")).toBeUndefined();
  });
});
