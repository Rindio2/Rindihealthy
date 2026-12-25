import "../src/config/load-env.js";
import {
  checkDatabaseReadiness,
  disconnectDatabase,
  getDatabase,
} from "../src/database/client.js";

const requiredCollections = [
  "User",
  "Product",
  "Ingredient",
  "Recipe",
  "Order",
  "Subscription",
  "DiscountCode",
  "Review",
];

const requiredIndexes: Record<string, string[]> = {
  User: ["User_email_key", "User_phone_unique_when_present"],
  Product: ["Product_slug_key"],
  Ingredient: ["Ingredient_slug_key"],
  Order: ["Order_orderCode_key", "Order_idempotencyKey_key"],
  DiscountCode: ["DiscountCode_code_key"],
};

async function main() {
  await checkDatabaseReadiness();
  const database = getDatabase();
  const collectionNames = new Set(
    (await database.listCollections({}, { nameOnly: true }).toArray()).map(
      (collection) => collection.name,
    ),
  );
  const missingCollections = requiredCollections.filter(
    (collection) => !collectionNames.has(collection),
  );
  if (missingCollections.length) {
    throw new Error(`Thiếu collections: ${missingCollections.join(", ")}. Hãy chạy db:provision.`);
  }

  for (const [collection, expectedNames] of Object.entries(requiredIndexes)) {
    const actualNames = new Set(
      (await database.collection(collection).listIndexes().toArray()).map(
        (index) => index.name,
      ),
    );
    const missing = expectedNames.filter((name) => !actualNames.has(name));
    if (missing.length) {
      throw new Error(`Collection ${collection} thiếu indexes: ${missing.join(", ")}.`);
    }
  }

  const hello = await database.command({ hello: 1 });
  console.info(
    `MongoDB hợp lệ: database=${database.databaseName}, topology=${hello.setName ? `replicaSet:${hello.setName}` : "standalone"}.`,
  );
}

main()
  .then(() => disconnectDatabase())
  .catch(async (error) => {
    console.error("Kiểm tra MongoDB thất bại:", error instanceof Error ? error.message : error);
    await disconnectDatabase();
    process.exit(1);
  });
