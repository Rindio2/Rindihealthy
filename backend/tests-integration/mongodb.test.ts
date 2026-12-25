import { MongoServerError } from "mongodb";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  checkDatabaseReadiness,
  disconnectDatabase,
  getDatabase,
} from "../src/database/client.js";
import { MongoOrderRepository } from "../src/repositories/mongodb-order-repository.js";
import { OrderUniqueConflictError } from "../src/repositories/order-repository.js";
import { MongoUserRepository } from "../src/repositories/user-repository.js";
import type { OrderRecord } from "../src/types/order.js";

const userRepository = new MongoUserRepository();
const orderRepository = new MongoOrderRepository();
const testCollections = [
  "Payment",
  "OrderItem",
  "RecipeIngredient",
  "Subscription",
  "Order",
  "Address",
  "Review",
  "Recipe",
  "User",
  "Product",
  "Ingredient",
  "DiscountCode",
];

async function clearDatabase() {
  const database = getDatabase();
  if (!database.databaseName.endsWith("_test")) {
    throw new Error("Integration test chỉ được phép xóa database có hậu tố _test.");
  }
  for (const collection of testCollections) {
    await database.collection(collection).deleteMany({});
  }
}

function createOrder(overrides: Partial<OrderRecord> = {}): OrderRecord {
  const deliveryDate = "2026-09-15";
  return {
    orderCode: "GS260901-MONGO1",
    idempotencyKey: "25dbea46-e62e-4ce7-a978-1a51d40b54ef",
    idempotencyHash: "a".repeat(64),
    customerName: "Nguyễn Mongo",
    email: "mongo@example.test",
    phone: "0901000001",
    shippingAddressSnapshot: {
      line1: "1 Đường Kiểm Thử",
      ward: "Phường 1",
      district: "Quận 1",
      province: "TP. Hồ Chí Minh",
    },
    items: [
      {
        id: "mongodb-item-1",
        productSlug: "original",
        productName: "Ginger Shot",
        recipeName: "Mongo integration",
        ingredientSlugs: ["ginger"],
        ingredientNames: ["Gừng"],
        spiceLevel: 3,
        sourLevel: 2,
        sweetLevel: 2,
        intensityLevel: 3,
        liquidColor: "#F59E0B",
        bottleCount: 1,
        quantity: 1,
        deliveryType: "ONCE",
        deliveryDate,
        unitPrice: 89_000,
      },
    ],
    totals: {
      subtotal: 89_000,
      discount: 0,
      shippingFee: 30_000,
      total: 119_000,
    },
    status: "PENDING",
    paymentMethod: "COD",
    paymentStatus: "PENDING",
    deliveryDate,
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

beforeAll(async () => {
  await checkDatabaseReadiness();
  await clearDatabase();
});

afterAll(async () => {
  await clearDatabase();
  await disconnectDatabase();
});

describe("MongoDB standalone persistence", () => {
  it("cho phép nhiều user không có phone nhưng chặn phone trùng bằng partial unique index", async () => {
    await userRepository.create({ name: "User A", email: "a@example.test" });
    await userRepository.create({ name: "User B", email: "b@example.test" });
    await userRepository.create({ name: "User C", email: "c@example.test", phone: "0909000000" });

    await expect(
      userRepository.create({ name: "User D", email: "d@example.test", phone: "0909000000" }),
    ).rejects.toSatisfy(
      (error: unknown) => error instanceof MongoServerError && error.code === 11_000,
    );
  });

  it("cập nhật user và địa chỉ nhúng bằng một document atomic", async () => {
    const user = await userRepository.create({
      name: "Khách Mongo",
      email: "address@example.test",
    });
    const updated = await userRepository.updateProfile(user.id, {
      name: "Khách Mongo Đã Sửa",
      address: {
        line1: "2 Đường Standalone",
        ward: "Phường 2",
        district: "Quận 2",
        province: "TP. Hồ Chí Minh",
      },
    });

    expect(updated?.name).toBe("Khách Mongo Đã Sửa");
    expect(updated?.address?.line1).toBe("2 Đường Standalone");
    expect(
      await getDatabase().collection<{ _id: string }>("User").countDocuments({
        _id: user.id,
        "address.line1": "2 Đường Standalone",
      }),
    ).toBe(1);
  });

  it("lưu nguyên đơn và items trong một document, tìm kiếm và cập nhật atomic", async () => {
    const order = createOrder();
    const created = await orderRepository.create(order);

    expect(created.orderCode).toBe(order.orderCode);
    expect(created.items).toHaveLength(1);
    expect(
      await getDatabase().collection("Order").countDocuments({
        orderCode: order.orderCode,
        "items.0.recipeName": "Mongo integration",
      }),
    ).toBe(1);

    const page = await orderRepository.listPage({ query: "nguyễn mongo", skip: 0, take: 10 });
    expect(page.filteredCount).toBe(1);

    const updated = await orderRepository.updateStatus(
      order.orderCode,
      "CONFIRMED",
      "PAID",
      "PENDING",
      "PENDING",
    );
    expect(updated?.status).toBe("CONFIRMED");
    expect(updated?.paymentStatus).toBe("PAID");
  });

  it("chặn idempotency key trùng ở cấp database", async () => {
    const first = createOrder({
      orderCode: "GS260901-MONGO2",
      idempotencyKey: "c90e2d31-1495-499d-b2dd-12ae2903be75",
    });
    await orderRepository.create(first);

    await expect(
      orderRepository.create(
        createOrder({
          orderCode: "GS260901-MONGO3",
          idempotencyKey: first.idempotencyKey,
        }),
      ),
    ).rejects.toBeInstanceOf(OrderUniqueConflictError);
  });
});
