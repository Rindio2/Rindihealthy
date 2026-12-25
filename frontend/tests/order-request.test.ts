import { describe, expect, it } from "vitest";
import { buildCreateOrderRequest } from "@/lib/orders/request";
import type { CartItem } from "@/types/cart";

const checkout = {
  customerName: "Nguyễn Minh Anh",
  phone: "0901234567",
  email: "minhanh@example.com",
  line1: "12 Nguyễn Huệ",
  ward: "Bến Nghé",
  district: "Quận 1",
  province: "TP. Hồ Chí Minh",
  note: "",
  deliveryDate: "2026-08-28",
  paymentMethod: "COD" as const,
};

const item: CartItem = {
  id: "custom-test",
  productSlug: "original-citrus",
  productName: "Original Citrus",
  recipeName: "Công thức thử",
  ingredientSlugs: ["mat-ong"],
  ingredientNames: ["Mật ong"],
  spiceLevel: 2,
  sourLevel: 3,
  sweetLevel: 4,
  intensityLevel: 2,
  liquidColor: "#FBBF24",
  bottleCount: 6,
  quantity: 1,
  deliveryType: "ONCE",
  deliveryDate: "2026-08-28",
  unitPrice: 102000,
};

describe("create order request", () => {
  it("giữ đúng cấu trúc checkout và đầy đủ trường sản phẩm backend yêu cầu", () => {
    expect(buildCreateOrderRequest(checkout, [item])).toEqual({
      checkout,
      items: [item],
    });
  });
});
