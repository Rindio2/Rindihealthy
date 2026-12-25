import "../src/config/load-env.js";
import type { Document, IndexDescription } from "mongodb";
import {
  checkDatabaseReadiness,
  disconnectDatabase,
  getDatabase,
} from "../src/database/client.js";

type CollectionDefinition = {
  name: string;
  validator: Document;
  indexes?: IndexDescription[];
};

const stringId = { bsonType: "string", minLength: 1 };
const date = { bsonType: "date" };

const collections: CollectionDefinition[] = [
  {
    name: "User",
    validator: {
      $jsonSchema: {
        bsonType: "object",
        required: ["_id", "name", "email", "role", "createdAt", "updatedAt"],
        properties: {
          _id: stringId,
          name: { bsonType: "string", minLength: 1 },
          email: { bsonType: "string", minLength: 3 },
          phone: { bsonType: ["string", "null"] },
          passwordHash: { bsonType: ["string", "null"] },
          role: { enum: ["CUSTOMER", "ADMIN"] },
          address: {
            bsonType: ["object", "null"],
            properties: {
              line1: { bsonType: "string" },
              ward: { bsonType: "string" },
              district: { bsonType: "string" },
              province: { bsonType: "string" },
              note: { bsonType: ["string", "null"] },
            },
          },
          createdAt: date,
          updatedAt: date,
        },
      },
    },
    indexes: [
      { key: { email: 1 }, name: "User_email_key", unique: true },
      {
        key: { phone: 1 },
        name: "User_phone_unique_when_present",
        unique: true,
        partialFilterExpression: { phone: { $type: "string" } },
      },
      { key: { createdAt: -1 }, name: "User_createdAt_idx" },
    ],
  },
  {
    name: "Address",
    validator: { $jsonSchema: { bsonType: "object" } },
    indexes: [{ key: { userId: 1 }, name: "Address_userId_idx" }],
  },
  {
    name: "Product",
    validator: {
      $and: [
        {
          $jsonSchema: {
            bsonType: "object",
            required: [
              "_id",
              "slug",
              "name",
              "description",
              "basePrice",
              "imageUrl",
              "liquidColor",
              "spiceLevel",
              "isActive",
            ],
            properties: {
              _id: stringId,
              slug: { bsonType: "string" },
              basePrice: { bsonType: ["int", "long", "double", "decimal"], minimum: 0 },
              spiceLevel: { bsonType: ["int", "long"], minimum: 1, maximum: 5 },
            },
          },
        },
      ],
    },
    indexes: [
      { key: { slug: 1 }, name: "Product_slug_key", unique: true },
      { key: { isActive: 1 }, name: "Product_isActive_idx" },
      {
        key: { isActive: 1, featured: -1, name: 1 },
        name: "Product_isActive_featured_name_idx",
      },
    ],
  },
  {
    name: "Ingredient",
    validator: {
      $jsonSchema: {
        bsonType: "object",
        required: ["_id", "slug", "name", "description", "additionalPrice", "imageUrl", "isActive"],
        properties: {
          _id: stringId,
          slug: { bsonType: "string" },
          additionalPrice: { bsonType: ["int", "long", "double", "decimal"], minimum: 0 },
        },
      },
    },
    indexes: [
      { key: { slug: 1 }, name: "Ingredient_slug_key", unique: true },
      { key: { isActive: 1 }, name: "Ingredient_isActive_idx" },
      {
        key: { isActive: 1, name: 1 },
        name: "Ingredient_isActive_name_idx",
      },
    ],
  },
  {
    name: "Recipe",
    validator: { $jsonSchema: { bsonType: "object", required: ["_id", "name", "baseProductId"] } },
    indexes: [
      { key: { userId: 1 }, name: "Recipe_userId_idx" },
      { key: { baseProductId: 1 }, name: "Recipe_baseProductId_idx" },
    ],
  },
  {
    name: "RecipeIngredient",
    validator: { $jsonSchema: { bsonType: "object" } },
    indexes: [
      { key: { ingredientId: 1 }, name: "RecipeIngredient_ingredientId_idx" },
      {
        key: { recipeId: 1, ingredientId: 1 },
        name: "RecipeIngredient_recipeId_ingredientId_key",
        unique: true,
      },
    ],
  },
  {
    name: "Order",
    validator: {
      $jsonSchema: {
        bsonType: "object",
        required: [
          "_id",
          "orderCode",
          "idempotencyKey",
          "idempotencyHash",
          "customerName",
          "email",
          "phone",
          "shippingAddressSnapshot",
          "items",
          "totals",
          "status",
          "paymentMethod",
          "paymentStatus",
          "deliveryDate",
          "createdAt",
          "updatedAt",
        ],
        properties: {
          _id: stringId,
          orderCode: { bsonType: "string" },
          idempotencyKey: { bsonType: "string" },
          idempotencyHash: { bsonType: "string" },
          items: { bsonType: "array", minItems: 1 },
          totals: {
            bsonType: "object",
            required: ["subtotal", "discount", "shippingFee", "total"],
          },
          status: { enum: ["PENDING", "CONFIRMED", "PREPARING", "SHIPPING", "COMPLETED", "CANCELLED"] },
          paymentMethod: { enum: ["COD", "BANK_TRANSFER"] },
          paymentStatus: { enum: ["PENDING", "PAID", "FAILED", "REFUNDED"] },
          deliveryDate: { bsonType: "string" },
          createdAt: date,
          updatedAt: date,
          cancelledAt: { bsonType: ["date", "null"] },
        },
      },
    },
    indexes: [
      { key: { orderCode: 1 }, name: "Order_orderCode_key", unique: true },
      { key: { idempotencyKey: 1 }, name: "Order_idempotencyKey_key", unique: true },
      { key: { createdAt: -1 }, name: "Order_createdAt_desc_idx" },
      { key: { userId: 1 }, name: "Order_userId_idx" },
      { key: { userId: 1, createdAt: -1 }, name: "Order_userId_createdAt_desc_idx" },
      { key: { status: 1, createdAt: 1 }, name: "Order_status_createdAt_idx" },
      { key: { status: 1, createdAt: -1 }, name: "Order_status_createdAt_desc_idx" },
      { key: { email: 1 }, name: "Order_email_idx" },
    ],
  },
  {
    name: "OrderItem",
    validator: { $jsonSchema: { bsonType: "object" } },
    indexes: [
      { key: { orderId: 1 }, name: "OrderItem_orderId_idx" },
      { key: { productId: 1 }, name: "OrderItem_productId_idx" },
      { key: { recipeId: 1 }, name: "OrderItem_recipeId_idx" },
    ],
  },
  {
    name: "Payment",
    validator: { $jsonSchema: { bsonType: "object" } },
    indexes: [
      { key: { transactionCode: 1 }, name: "Payment_transactionCode_key", unique: true },
      { key: { orderId: 1 }, name: "Payment_orderId_idx" },
    ],
  },
  {
    name: "Subscription",
    validator: { $jsonSchema: { bsonType: "object" } },
    indexes: [{ key: { userId: 1, status: 1 }, name: "Subscription_userId_status_idx" }],
  },
  {
    name: "DiscountCode",
    validator: {
      $jsonSchema: {
        bsonType: "object",
        required: ["_id", "code", "type", "value", "minimumOrder", "startsAt", "isActive"],
      },
    },
    indexes: [
      { key: { code: 1 }, name: "DiscountCode_code_key", unique: true },
      {
        key: { isActive: 1, startsAt: 1, expiresAt: 1 },
        name: "DiscountCode_isActive_startsAt_expiresAt_idx",
      },
    ],
  },
  {
    name: "Review",
    validator: {
      $jsonSchema: {
        bsonType: "object",
        required: ["_id", "userName", "rating", "content", "recipeName", "isVerified", "createdAt"],
        properties: {
          rating: { bsonType: ["int", "long"], minimum: 1, maximum: 5 },
          createdAt: date,
        },
      },
    },
    indexes: [
      { key: { isVerified: 1, createdAt: 1 }, name: "Review_isVerified_createdAt_idx" },
      { key: { createdAt: -1 }, name: "Review_createdAt_desc_idx" },
      { key: { userId: 1 }, name: "Review_userId_idx" },
    ],
  },
];

async function ensureCollection(definition: CollectionDefinition) {
  const database = getDatabase();
  const exists = await database
    .listCollections({ name: definition.name }, { nameOnly: true })
    .hasNext();
  if (!exists) await database.createCollection(definition.name);

  await database.command({
    collMod: definition.name,
    validator: definition.validator,
    validationLevel: "strict",
    validationAction: "error",
  });
  if (definition.indexes?.length) {
    await database.collection(definition.name).createIndexes(definition.indexes);
  }
}

async function main() {
  await checkDatabaseReadiness();
  for (const definition of collections) await ensureCollection(definition);
  console.info(`MongoDB đã provision ${collections.length} collections cùng indexes/validators.`);
}

main()
  .then(() => disconnectDatabase())
  .catch(async (error) => {
    console.error("Provision MongoDB thất bại:", error instanceof Error ? error.message : error);
    await disconnectDatabase();
    process.exit(1);
  });
