import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { orderService } from "../src/services/order-service.js";

const checkout = {
  customerName: "Khách Retry",
  email: "retry@example.com",
  phone: "0901234567",
  line1: "12 Nguyễn Huệ",
  ward: "Bến Nghé",
  district: "Quận 1",
  province: "TP. Hồ Chí Minh",
  deliveryDate: "2026-08-25",
  paymentMethod: "COD" as const,
};

const items = [
  {
    id: "retry-item",
    productSlug: "original-citrus",
    productName: "Original Citrus",
    recipeName: "Retry Shot",
    ingredientSlugs: [] as string[],
    ingredientNames: [] as string[],
    spiceLevel: 3,
    sourLevel: 3,
    sweetLevel: 3,
    intensityLevel: 3,
    liquidColor: "#F59E0B",
    bottleCount: 6,
    quantity: 1,
    deliveryType: "ONCE" as const,
    deliveryDate: "2026-08-25",
    unitPrice: 1,
  },
];

describe("order idempotency across time", () => {
  it("trả đơn đã lưu dù lead-time đã trôi qua", async () => {
    const key = randomUUID();
    const created = await orderService.createOrder(
      checkout,
      items,
      key,
      new Date("2026-08-23T00:00:00.000Z"),
    );
    const replay = await orderService.createOrder(
      checkout,
      items,
      key,
      new Date("2026-08-26T00:00:00.000Z"),
    );

    expect(replay.orderCode).toBe(created.orderCode);
  });

  it("vẫn từ chối đơn mới khi ngày giao không còn đủ lead-time", async () => {
    await expect(
      orderService.createOrder(
        checkout,
        items,
        randomUUID(),
        new Date("2026-08-26T00:00:00.000Z"),
      ),
    ).rejects.toMatchObject({
      status: 400,
      code: "DELIVERY_DATE_TOO_SOON",
    });
  });
});
