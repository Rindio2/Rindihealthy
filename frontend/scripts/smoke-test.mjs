import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const baseUrl = process.env.SMOKE_BASE_URL ?? "http://localhost:3000";

function getDeliveryDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts();
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const date = new Date(
    Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day) + 3),
  );
  return date.toISOString().slice(0, 10);
}

const deliveryDate = getDeliveryDate();

const home = await fetch(baseUrl);
assert.equal(home.status, 200, "Trang chủ phải trả về 200");
const html = await home.text();
assert.match(html, /GINGER SPARK/, "Trang chủ phải chứa thương hiệu");

const products = await fetch(`${baseUrl}/api/products`).then((response) =>
  response.json(),
);
assert.equal(products.ok, true);
assert.ok(products.data.length >= 5);

const discount = await fetch(`${baseUrl}/api/discounts/validate`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ code: "GINGER10", subtotal: 320000 }),
}).then((response) => response.json());
assert.equal(discount.ok, true);
assert.equal(discount.data.amount, 32000);

const idempotencyKey = randomUUID();
const orderPayload = {
  checkout: {
    customerName: "Nguyễn Minh Anh",
    phone: "0901234567",
    email: "minhanh@example.com",
    line1: "12 Nguyễn Huệ",
    ward: "Bến Nghé",
    district: "Quận 1",
    province: "TP. Hồ Chí Minh",
    note: "",
    deliveryDate,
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
      deliveryDate,
      unitPrice: 1,
    },
  ],
};
const createOrder = () => fetch(`${baseUrl}/api/orders`, {
  method: "POST",
  headers: {
    "content-type": "application/json",
    "Idempotency-Key": idempotencyKey,
  },
  body: JSON.stringify(orderPayload),
});
const orderResponse = await createOrder();
assert.equal(orderResponse.status, 201);
const order = await orderResponse.json();
assert.equal(order.ok, true);
assert.equal(order.data.items[0].unitPrice, 210000);
assert.equal(order.data.totals.total, 219000);
assert.equal("idempotencyKey" in order.data, false);

const replayResponse = await createOrder();
assert.equal(replayResponse.status, 201);
const replay = await replayResponse.json();
assert.equal(replay.data.orderCode, order.data.orderCode);

const lookup = await fetch(`${baseUrl}/api/orders/lookup`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    code: order.data.orderCode,
    phone: "0901234567",
  }),
}).then((response) => response.json());
assert.equal(lookup.ok, true);
assert.equal(lookup.data.orderCode, order.data.orderCode);

console.log(
  `Smoke test hoàn tất: ${products.data.length} sản phẩm, mã GINGER10, đơn ${order.data.orderCode}, tổng ${order.data.totals.total} VND.`,
);
