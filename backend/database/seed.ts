import "../src/config/load-env.js";
import type { Document } from "mongodb";
import {
  checkDatabaseReadiness,
  disconnectDatabase,
  getDatabase,
} from "../src/database/client.js";
import { discountCodes, ingredients, products, reviews } from "../src/data/catalog.js";

type StringIdDocument = Document & { _id: string };

function collection(name: string) {
  return getDatabase().collection<StringIdDocument>(name);
}

async function main() {
  await checkDatabaseReadiness();

  for (const product of products) {
    const { id, ...fields } = product;
    await collection("Product").updateOne(
      { slug: product.slug },
      { $set: fields, $setOnInsert: { _id: id } },
      { upsert: true },
    );
  }

  for (const ingredient of ingredients) {
    const { id, ...fields } = ingredient;
    await collection("Ingredient").updateOne(
      { slug: ingredient.slug },
      {
        $set: { ...fields, benefits: ingredient.benefits ?? [] },
        $setOnInsert: { _id: id },
      },
      { upsert: true },
    );
  }

  for (const [index, product] of products.entries()) {
    const recipeId = `recipe_seed_${index + 1}`;
    await collection("Recipe").updateOne(
      { _id: recipeId },
      {
        $set: {
          name: product.name,
          baseProductId: product.id,
          spiceLevel: product.spiceLevel,
          sourLevel: 2,
          sweetLevel: 2,
          intensityLevel: 3,
          liquidColor: product.liquidColor,
        },
        $setOnInsert: { userId: null, createdAt: new Date() },
      },
      { upsert: true },
    );
  }

  for (const review of reviews) {
    const { id, createdAt, ...fields } = review;
    await collection("Review").updateOne(
      { _id: id },
      {
        $set: { ...fields, createdAt: new Date(`${createdAt}T00:00:00.000Z`) },
        $setOnInsert: { userId: null },
      },
      { upsert: true },
    );
  }

  await collection("DiscountCode").updateOne(
    { code: discountCodes.GINGER10.code },
    {
      $set: {
        type: discountCodes.GINGER10.type,
        value: discountCodes.GINGER10.value,
        minimumOrder: discountCodes.GINGER10.minimumOrder,
        startsAt: new Date("2026-01-01T00:00:00.000Z"),
        expiresAt: new Date("2027-12-31T00:00:00.000Z"),
        isActive: true,
      },
      $setOnInsert: { _id: "discount_ginger10", resetAt: null },
    },
    { upsert: true },
  );

  console.info(
    `MongoDB seed hoàn tất: ${products.length} products, ${ingredients.length} ingredients, ${reviews.length} reviews.`,
  );
}

main()
  .then(() => disconnectDatabase())
  .catch(async (error) => {
    console.error("Seed MongoDB thất bại:", error instanceof Error ? error.message : error);
    await disconnectDatabase();
    process.exit(1);
  });
