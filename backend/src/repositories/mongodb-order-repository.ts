import {
  MongoServerError,
  type Collection,
  type Filter,
  type UpdateFilter,
} from "mongodb";
import { getDatabase } from "../database/client.js";
import type { OrderRecord, OrderStatus, PaymentStatus } from "../types/order.js";
import type { OrderListOptions, OrderRepository } from "./order-repository.js";
import { OrderUniqueConflictError } from "./order-repository.js";

type OrderDocument = Omit<
  OrderRecord,
  "createdAt" | "updatedAt" | "cancelledAt"
> & {
  _id: string;
  createdAt: Date;
  updatedAt: Date;
  cancelledAt?: Date;
};

const collectionName = "Order";
let indexesPromise: Promise<void> | undefined;

function normalizeCode(code: string) {
  return code.trim().toUpperCase();
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&");
}

function toDocument(order: OrderRecord): OrderDocument {
  const orderCode = normalizeCode(order.orderCode);
  const {
    createdAt: createdAtValue,
    updatedAt: updatedAtValue,
    cancelledAt: cancelledAtValue,
    ...fields
  } = structuredClone(order);
  const createdAt = new Date(createdAtValue);
  return {
    ...fields,
    _id: orderCode,
    orderCode,
    createdAt,
    updatedAt: updatedAtValue ? new Date(updatedAtValue) : createdAt,
    ...(cancelledAtValue ? { cancelledAt: new Date(cancelledAtValue) } : {}),
  };
}

function toOrderRecord(document: OrderDocument): OrderRecord {
  const { _id, createdAt, updatedAt, cancelledAt, ...order } = document;
  void _id;
  return {
    ...order,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
    ...(cancelledAt
      ? { cancelledAt: cancelledAt.toISOString() }
      : {}),
  };
}

function isDuplicateKeyError(error: unknown) {
  return error instanceof MongoServerError && error.code === 11_000;
}

async function ensureIndexes(collection: Collection<OrderDocument>) {
  if (!indexesPromise) {
    indexesPromise = Promise.all([
      collection.createIndex(
        { orderCode: 1 },
        { name: "Order_orderCode_key", unique: true },
      ),
      collection.createIndex(
        { idempotencyKey: 1 },
        { name: "Order_idempotencyKey_key", unique: true },
      ),
    ])
      .then(() => undefined)
      .catch((error: unknown) => {
        indexesPromise = undefined;
        throw error;
      });
  }
  await indexesPromise;
}

async function getOrderCollection() {
  const collection = getDatabase().collection<OrderDocument>(collectionName);
  await ensureIndexes(collection);
  return collection;
}

function buildListFilter(options: OrderListOptions): Filter<OrderDocument> {
  const filter: Filter<OrderDocument> = {};
  if (options.status) filter.status = options.status;

  const query = options.query?.trim();
  if (!query) return filter;

  const pattern = new RegExp(escapeRegex(query), "i");
  const searchableFields = [
    "orderCode",
    "customerName",
    "phone",
    "email",
    "shippingAddressSnapshot.line1",
    "shippingAddressSnapshot.ward",
    "shippingAddressSnapshot.district",
    "shippingAddressSnapshot.province",
  ] as const;
  filter.$or = searchableFields.map(
    (field) => ({ [field]: pattern }) as Filter<OrderDocument>,
  );
  return filter;
}

export class MongoOrderRepository implements OrderRepository {
  async create(order: OrderRecord) {
    if (!order.idempotencyKey || !order.idempotencyHash) {
      throw new TypeError("Đơn hàng phải có khóa và mã băm idempotency.");
    }

    const document = toDocument(order);
    try {
      const collection = await getOrderCollection();
      await collection.insertOne(document);
      return toOrderRecord(document);
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new OrderUniqueConflictError();
      }
      throw error;
    }
  }

  async findByCode(code: string) {
    const collection = await getOrderCollection();
    const order = await collection.findOne({ orderCode: normalizeCode(code) });
    return order ? toOrderRecord(order) : null;
  }

  async findByIdempotencyKey(key: string) {
    const collection = await getOrderCollection();
    const order = await collection.findOne({ idempotencyKey: key });
    return order ? toOrderRecord(order) : null;
  }

  async findByUser(userId: string) {
    const collection = await getOrderCollection();
    const orders = await collection
      .find({ userId }, { projection: { idempotencyKey: 0, idempotencyHash: 0 } })
      .sort({ createdAt: -1 })
      .limit(200)
      .toArray();
    return orders.map(toOrderRecord);
  }

  async list() {
    const collection = await getOrderCollection();
    const orders = await collection
      .find({}, { projection: { idempotencyKey: 0, idempotencyHash: 0 } })
      .sort({ createdAt: -1 })
      .limit(500)
      .toArray();
    return orders.map(toOrderRecord);
  }

  async listPage(options: OrderListOptions) {
    const collection = await getOrderCollection();
    const filter = buildListFilter(options);
    const hasFilter = Object.keys(filter).length > 0;
    const [orders, totalCount, filteredCount] = await Promise.all([
      collection
        .find(filter, { projection: { idempotencyKey: 0, idempotencyHash: 0 } })
        .sort({ createdAt: -1 })
        .skip(options.skip)
        .limit(options.take)
        .toArray(),
      collection.estimatedDocumentCount(),
      hasFilter ? collection.countDocuments(filter) : Promise.resolve(null),
    ]);
    return {
      orders: orders.map(toOrderRecord),
      totalCount,
      filteredCount: filteredCount ?? totalCount,
    };
  }

  async updateStatus(
    code: string,
    status: OrderStatus,
    paymentStatus?: PaymentStatus,
    expectedStatus?: OrderStatus,
    expectedPaymentStatus?: PaymentStatus,
  ) {
    const collection = await getOrderCollection();
    const filter: Filter<OrderDocument> = {
      orderCode: normalizeCode(code),
      ...(expectedStatus ? { status: expectedStatus } : {}),
      ...(expectedPaymentStatus ? { paymentStatus: expectedPaymentStatus } : {}),
    };
    const now = new Date();
    const fields: Partial<OrderDocument> = {
      status,
      updatedAt: now,
      ...(paymentStatus ? { paymentStatus } : {}),
      ...(status === "CANCELLED"
        ? {
            cancelReason: "Quản trị viên huỷ đơn",
            cancelledAt: now,
          }
        : {}),
    };
    const updated = await collection.findOneAndUpdate(
      filter,
      { $set: fields },
      { returnDocument: "after" },
    );
    return updated ? toOrderRecord(updated) : null;
  }

  async updateOrder(code: string, updates: Partial<OrderRecord>) {
    const collection = await getOrderCollection();
    const now = new Date();
    const fields: Partial<OrderDocument> = {
      updatedAt: now,
      ...(updates.customerName !== undefined
        ? { customerName: updates.customerName }
        : {}),
      ...(updates.email !== undefined ? { email: updates.email } : {}),
      ...(updates.phone !== undefined ? { phone: updates.phone } : {}),
      ...(updates.shippingAddressSnapshot !== undefined
        ? { shippingAddressSnapshot: updates.shippingAddressSnapshot }
        : {}),
      ...(updates.deliveryDate !== undefined
        ? { deliveryDate: updates.deliveryDate }
        : {}),
    };
    const editEntry = {
      editedAt: now.toISOString(),
      note: "Admin cập nhật thông tin đơn hàng",
    };
    const update: UpdateFilter<OrderDocument> = {
      $set: fields,
      $push: { editHistory: { $each: [editEntry], $slice: -50 } },
    };
    const updated = await collection.findOneAndUpdate(
      { orderCode: normalizeCode(code) },
      update,
      { returnDocument: "after" },
    );
    return updated ? toOrderRecord(updated) : null;
  }

  async cancelOrder(code: string, reason: string) {
    const collection = await getOrderCollection();
    const now = new Date();
    const updated = await collection.findOneAndUpdate(
      {
        orderCode: normalizeCode(code),
        status: { $in: ["PENDING", "CONFIRMED"] },
      },
      {
        $set: {
          status: "CANCELLED",
          cancelReason: reason,
          cancelledAt: now,
          updatedAt: now,
        },
      },
      { returnDocument: "after" },
    );
    return updated ? toOrderRecord(updated) : null;
  }

  async delete(code: string) {
    const collection = await getOrderCollection();
    const result = await collection.deleteOne({ orderCode: normalizeCode(code) });
    return result.deletedCount > 0;
  }
}
