import { createHash, randomUUID } from "node:crypto";
import { MongoClient } from "mongodb";

const sourceUrl =
  process.env.MONGODB_SOURCE_URL ??
  "mongodb://127.0.0.1:27018/healthy?replicaSet=rs0&directConnection=true";
const targetUrl =
  process.env.DATABASE_URL ??
  "mongodb://127.0.0.1:27017/healthy?directConnection=true";

function describeTarget(url) {
  const parsed = new URL(url);
  return {
    host: parsed.hostname === "localhost" ? "127.0.0.1" : parsed.hostname,
    port: Number(parsed.port || 27017),
    database: decodeURIComponent(parsed.pathname.replace(/^\//, "")),
  };
}

const source = describeTarget(sourceUrl);
const target = describeTarget(targetUrl);
if (!source.database || !target.database) {
  throw new Error("Source và target URL phải chứa tên database.");
}
if (
  source.host === target.host &&
  source.port === target.port &&
  source.database === target.database
) {
  throw new Error("Source và target MongoDB không được trùng nhau.");
}
if (target.host !== "127.0.0.1" || target.port !== 27017) {
  throw new Error("Target bị từ chối: script này chỉ ghi vào 127.0.0.1:27017.");
}

const sourceClient = new MongoClient(sourceUrl, {
  appName: "rindi-healthy-migration-source",
  serverSelectionTimeoutMS: 5_000,
});
const targetClient = new MongoClient(targetUrl, {
  appName: "rindi-healthy-migration-target",
  serverSelectionTimeoutMS: 5_000,
});

const collectionNames = [
  "User",
  "Address",
  "Product",
  "Ingredient",
  "Recipe",
  "RecipeIngredient",
  "Order",
  "OrderItem",
  "Payment",
  "Subscription",
  "DiscountCode",
  "Review",
];

function dateOnly(value) {
  if (typeof value === "string") return value.slice(0, 10);
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return new Date(value).toISOString().slice(0, 10);
}

function groupBy(documents, key) {
  const grouped = new Map();
  for (const document of documents) {
    const value = document[key];
    if (typeof value !== "string") continue;
    const current = grouped.get(value) ?? [];
    current.push(document);
    grouped.set(value, current);
  }
  return grouped;
}

function identityFilter(collection, document) {
  if (collection === "User" && document.email) return { email: document.email };
  if ((collection === "Product" || collection === "Ingredient") && document.slug) {
    return { slug: document.slug };
  }
  if (collection === "Order" && document.orderCode) {
    return { orderCode: document.orderCode };
  }
  if (collection === "Payment" && document.transactionCode) {
    return { transactionCode: document.transactionCode };
  }
  if (collection === "DiscountCode" && document.code) return { code: document.code };
  return { _id: document._id };
}

async function main() {
  await Promise.all([sourceClient.connect(), targetClient.connect()]);
  const sourceDatabase = sourceClient.db(source.database);
  const targetDatabase = targetClient.db(target.database);
  await Promise.all([
    sourceDatabase.command({ ping: 1 }),
    targetDatabase.command({ ping: 1 }),
  ]);

  const availableSourceCollections = new Set(
    (await sourceDatabase.listCollections({}, { nameOnly: true }).toArray()).map(
      (collection) => collection.name,
    ),
  );
  const snapshots = new Map();
  for (const name of collectionNames) {
    snapshots.set(
      name,
      availableSourceCollections.has(name)
        ? await sourceDatabase.collection(name).find({}).toArray()
        : [],
    );
  }

  const addressesByUser = groupBy(snapshots.get("Address"), "userId");
  const itemsByOrder = groupBy(snapshots.get("OrderItem"), "orderId");
  const transformed = new Map(snapshots);

  transformed.set(
    "User",
    snapshots.get("User").map((user) => {
      const address = addressesByUser.get(String(user._id))?.[0];
      if (!address || user.address) return user;
      return {
        ...user,
        address: {
          line1: address.line1,
          ward: address.ward,
          district: address.district,
          province: address.province,
          ...(address.note ? { note: address.note } : {}),
        },
      };
    }),
  );

  transformed.set(
    "Order",
    snapshots.get("Order").map((order) => {
      if (Array.isArray(order.items) && order.totals) return order;
      const deliveryDate = dateOnly(order.deliveryDate);
      const items = (itemsByOrder.get(String(order._id)) ?? []).map((item) => ({
        ...(item.recipeSnapshot && typeof item.recipeSnapshot === "object"
          ? item.recipeSnapshot
          : {}),
        id: item.recipeSnapshot?.id ?? String(item._id),
        productName: item.recipeSnapshot?.productName ?? item.nameSnapshot,
        recipeName: item.recipeSnapshot?.recipeName ?? item.nameSnapshot,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        deliveryDate,
      }));
      return {
        ...order,
        idempotencyKey: order.idempotencyKey ?? randomUUID(),
        idempotencyHash:
          order.idempotencyHash ??
          createHash("sha256").update(`legacy:${order.orderCode}`).digest("hex"),
        items,
        totals: {
          subtotal: order.subtotal,
          discount: order.discount,
          shippingFee: order.shippingFee,
          total: order.total,
        },
        deliveryDate,
        createdAt: new Date(order.createdAt ?? Date.now()),
        updatedAt: new Date(order.updatedAt ?? order.createdAt ?? Date.now()),
        ...(order.cancelledAt
          ? { cancelledAt: new Date(order.cancelledAt) }
          : {}),
      };
    }),
  );

  const summary = [];
  for (const name of collectionNames) {
    const documents = transformed.get(name);
    if (documents.length > 0) {
      await targetDatabase.collection(name).bulkWrite(
        documents.map((document) => {
          const { _id, ...fields } = document;
          return {
            updateOne: {
              filter: identityFilter(name, document),
              update: { $set: fields, $setOnInsert: { _id } },
              upsert: true,
            },
          };
        }),
        { ordered: true },
      );
    }
    const targetCount = await targetDatabase.collection(name).countDocuments();
    if (targetCount < documents.length) {
      throw new Error(
        `Đối chiếu ${name} thất bại: source=${documents.length}, target=${targetCount}.`,
      );
    }
    summary.push({ collection: name, source: documents.length, target: targetCount });
  }

  console.table(summary);
  console.info(
    `Đã đồng bộ không xóa dữ liệu từ ${source.host}:${source.port}/${source.database} ` +
      `sang ${target.host}:${target.port}/${target.database}.`,
  );
}

main()
  .catch((error) => {
    console.error("Migration MongoDB thất bại:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await Promise.allSettled([sourceClient.close(), targetClient.close()]);
  });
