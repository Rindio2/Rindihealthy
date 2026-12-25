import { describe, expect, it } from "vitest";
import { orderService } from "../src/services/order-service.js";

describe("User Orders & Order Cancellation", () => {
  const deliveryDate = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);

  it("cho phép gắn userId khi tạo đơn hàng và lấy danh sách đơn của khách", async () => {
    const customerId = `user_${Date.now()}`;
    const order = await orderService.createOrder(
      {
        customerName: "Nguyễn Văn Đạt",
        email: "dat.nguyen@example.com",
        phone: "0918889999",
        line1: "456 Hai Bà Trưng",
        ward: "Tân Định",
        district: "Quận 1",
        province: "TP. Hồ Chí Minh",
        deliveryDate,
        paymentMethod: "COD",
        userId: customerId,
      },
      [
        {
          id: "item-custom-test",
          productSlug: "original-citrus",
          productName: "Original Citrus",
          recipeName: "Đạt Custom Shot",
          ingredientSlugs: ["mat-ong"],
          ingredientNames: ["Mật ong"],
          spiceLevel: 4,
          sourLevel: 2,
          sweetLevel: 3,
          intensityLevel: 4,
          liquidColor: "#EE9B00",
          bottleCount: 7,
          quantity: 1,
          deliveryType: "ONCE",
          deliveryDate,
          unitPrice: 105000,
        },
      ],
    );

    expect(order.userId).toBe(customerId);
    expect(order.orderCode).toMatch(/^GS/);

    const userOrders = await orderService.listUserOrders(customerId);
    expect(userOrders.length).toBeGreaterThanOrEqual(1);
    expect(userOrders.some((o) => o.orderCode === order.orderCode)).toBe(true);
  });

  it("cho phép khách hàng huỷ đơn ở trạng thái PENDING hoặc CONFIRMED kèm lý do", async () => {
    const order = await orderService.createOrder(
      {
        customerName: "Khách Muốn Huỷ",
        email: "cancel.test@example.com",
        phone: "0911223344",
        line1: "100 Lê Lợi",
        ward: "Bến Thành",
        district: "Quận 1",
        province: "TP. Hồ Chí Minh",
        deliveryDate,
        paymentMethod: "COD",
      },
      [
        {
          id: "item-cancel-test",
          productSlug: "tropical-ginger",
          productName: "Tropical Ginger",
          recipeName: "Shot Huỷ",
          ingredientSlugs: [],
          ingredientNames: [],
          spiceLevel: 3,
          sourLevel: 3,
          sweetLevel: 2,
          intensityLevel: 3,
          liquidColor: "#FACC15",
          bottleCount: 7,
          quantity: 1,
          deliveryType: "ONCE",
          deliveryDate,
          unitPrice: 105000,
        },
      ],
    );

    expect(order.status).toBe("PENDING");

    const cancelled = await orderService.cancelOrder(
      order.orderCode,
      "Khách muốn đổi ngày nhận hàng",
    );

    expect(cancelled?.status).toBe("CANCELLED");
    expect(cancelled?.cancelReason).toBe("Khách muốn đổi ngày nhận hàng");
    expect(cancelled?.cancelledAt).toBeDefined();
  });

  it("không cho phép huỷ đơn đã SHIPPING hoặc COMPLETED", async () => {
    const order = await orderService.createOrder(
      {
        customerName: "Khách Đang Giao",
        email: "shipping.test@example.com",
        phone: "0933221100",
        line1: "200 Nguyễn Thị Minh Khai",
        ward: "Phường 6",
        district: "Quận 3",
        province: "TP. Hồ Chí Minh",
        deliveryDate,
        paymentMethod: "COD",
      },
      [
        {
          id: "item-ship-test",
          productSlug: "original-citrus",
          productName: "Original Citrus",
          recipeName: "Shot Đang Giao",
          ingredientSlugs: [],
          ingredientNames: [],
          spiceLevel: 4,
          sourLevel: 2,
          sweetLevel: 2,
          intensityLevel: 3,
          liquidColor: "#F59E0B",
          bottleCount: 7,
          quantity: 1,
          deliveryType: "ONCE",
          deliveryDate,
          unitPrice: 105000,
        },
      ],
    );

    await orderService.updateOrderStatus(order.orderCode, "CONFIRMED");
    await orderService.updateOrderStatus(order.orderCode, "PREPARING");
    await orderService.updateOrderStatus(order.orderCode, "SHIPPING");

    await expect(
      orderService.cancelOrder(order.orderCode, "Huỷ muộn"),
    ).rejects.toThrow("Chỉ có thể huỷ đơn");
  });
});
