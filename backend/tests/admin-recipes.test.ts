import { describe, expect, it } from "vitest";
import { catalogService } from "../src/services/catalog-service.js";

describe("Admin Recipe & Catalog Management", () => {
  it("cho phép admin liệt kê, tạo mới và chỉnh sửa công thức sản phẩm", async () => {
    const initialProducts = await catalogService.listProducts(true);
    expect(initialProducts.length).toBeGreaterThan(0);

    // Tạo công thức mới
    const newProduct = await catalogService.createProduct({
      name: "Chanh Gừng Sả Mật Ong",
      slug: "lemon-ginger-lemongrass",
      description: "Công thức đặc biệt ấm họng sảng khoái ngày giao mùa.",
      basePrice: 18000,
      imageUrl: "/og.jpg",
      liquidColor: "#F59E0B",
      spiceLevel: 3,
      accent: "#F59E0B",
      ingredients: ["Gừng tươi", "Chanh vàng", "Sả", "Mật ong"],
      featured: true,
      isActive: true,
    });

    expect(newProduct.id).toBeDefined();
    expect(newProduct.name).toBe("Chanh Gừng Sả Mật Ong");

    // Chỉnh sửa công thức
    const updated = await catalogService.updateProduct(newProduct.id, {
      basePrice: 20000,
      spiceLevel: 4,
      description: "Mô tả công thức đã cập nhật bởi Quản trị viên.",
    });

    expect(updated?.basePrice).toBe(20000);
    expect(updated?.spiceLevel).toBe(4);
    expect(updated?.description).toBe("Mô tả công thức đã cập nhật bởi Quản trị viên.");
  });

  it("cho phép admin quản lý nguyên liệu thành phần", async () => {
    const ingredients = await catalogService.listIngredients(true);
    expect(ingredients.length).toBeGreaterThan(0);

    const first = ingredients[0];
    const updated = await catalogService.updateIngredient(first.id, {
      description: "Nguyên liệu tươi chọn lọc loại 1",
    });

    expect(updated?.description).toBe("Nguyên liệu tươi chọn lọc loại 1");
  });
});
