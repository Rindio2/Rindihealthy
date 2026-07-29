import assert from "node:assert/strict";

const baseUrl = process.env.SMOKE_BASE_URL ?? "http://localhost:3000";

const home = await fetch(baseUrl);
assert.equal(home.status, 200, "Trang chủ phải trả về 200");
const html = await home.text();
assert.match(html, /GINGER SPARK/, "Trang chủ phải chứa thương hiệu");

const products = await fetch(`${baseUrl}/api/products`).then((response) =>
  response.json(),
);
assert.equal(products.ok, true);
assert.equal(products.data.length, 5);

const discount = await fetch(`${baseUrl}/api/discounts/validate`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ code: "GINGER10", subtotal: 320000 }),
}).then((response) => response.json());
assert.equal(discount.ok, true);
assert.equal(discount.data.amount, 32000);

const orderResponse = await fetch(`${baseUrl}/api/orders`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    checkout: {
      customerName: "Nguyễn Minh Anh",
      phone: "0901234567",
      email: "minhanh@example.com",
      line1: "12 Nguyễn Huệ",
      ward: "Bến Nghé",
      district: "Quận 1",
      province: "TP. Hồ Chí Minh",
      note: "",
      deliveryDate: "2026-08-02",
      paymentMethod: "COD",
      discountCode: "GINGER10",
    },
    items: [
      {
        id: "smoke-item",
        productSlug: "original-fire",
        productName: "Original Fire",
        recipeName: "Smoke Test",
        ingredientSlugs: [],
        ingredientNames: [],
        spiceLevel: 4,
        sourLevel: 2,
        sweetLevel: 2,
        intensityLevel: 3,
        liquidColor: "#F6B73C",
        bottleCount: 14,
        quantity: 1,
        deliveryType: "ONCE",
        deliveryDate: "2026-08-02",
        unitPrice: 1,
      },
    ],
  }),
});
assert.equal(orderResponse.status, 201);
const order = await orderResponse.json();
assert.equal(order.ok, true);
assert.equal(order.data.items[0].unitPrice, 546000);
assert.equal(order.data.totals.total, 491400);

const lookup = await fetch(
  `${baseUrl}/api/orders/${order.data.orderCode}`,
).then((response) => response.json());
assert.equal(lookup.ok, true);
assert.equal(lookup.data.orderCode, order.data.orderCode);

console.log(
  `Smoke test hoàn tất: 5 sản phẩm, mã GINGER10, đơn ${order.data.orderCode}, tổng ${order.data.totals.total} VND.`,
);
