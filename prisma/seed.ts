import { PrismaClient } from "@prisma/client";
import { discountCodes, ingredients, products, reviews } from "../data/catalog";

const prisma = new PrismaClient();

async function main() {
  for (const product of products) {
    await prisma.product.upsert({
      where: { slug: product.slug },
      update: {
        name: product.name,
        description: product.description,
        basePrice: product.basePrice,
        imageUrl: product.imageUrl,
        liquidColor: product.liquidColor,
        spiceLevel: product.spiceLevel,
        isActive: product.isActive,
      },
      create: {
        id: product.id,
        slug: product.slug,
        name: product.name,
        description: product.description,
        basePrice: product.basePrice,
        imageUrl: product.imageUrl,
        liquidColor: product.liquidColor,
        spiceLevel: product.spiceLevel,
        isActive: product.isActive,
      },
    });
  }

  for (const ingredient of ingredients) {
    await prisma.ingredient.upsert({
      where: { slug: ingredient.slug },
      update: {
        name: ingredient.name,
        description: ingredient.description,
        additionalPrice: ingredient.additionalPrice,
        imageUrl: ingredient.imageUrl,
        isActive: ingredient.isActive,
      },
      create: {
        id: ingredient.id,
        slug: ingredient.slug,
        name: ingredient.name,
        description: ingredient.description,
        additionalPrice: ingredient.additionalPrice,
        imageUrl: ingredient.imageUrl,
        isActive: ingredient.isActive,
      },
    });
  }

  const recipeNames = [
    "Lửa nguyên bản",
    "Chanh bật nhịp",
    "Nghệ vàng sâu vị",
    "Dứa nhẹ tênh",
    "Cam chiều rực rỡ",
  ];

  for (const [index, product] of products.entries()) {
    await prisma.recipe.upsert({
      where: { id: `recipe_seed_${index + 1}` },
      update: {
        name: recipeNames[index],
        spiceLevel: product.spiceLevel,
        liquidColor: product.liquidColor,
      },
      create: {
        id: `recipe_seed_${index + 1}`,
        name: recipeNames[index],
        baseProductId: product.id,
        spiceLevel: product.spiceLevel,
        sourLevel: index === 1 ? 4 : 2,
        sweetLevel: index === 3 || index === 4 ? 4 : 2,
        intensityLevel: 3,
        liquidColor: product.liquidColor,
      },
    });
  }

  for (const review of reviews) {
    await prisma.review.upsert({
      where: { id: review.id },
      update: review,
      create: review,
    });
  }

  await prisma.discountCode.upsert({
    where: { code: discountCodes.GINGER10.code },
    update: {
      value: discountCodes.GINGER10.value,
      minimumOrder: discountCodes.GINGER10.minimumOrder,
      isActive: true,
    },
    create: {
      code: discountCodes.GINGER10.code,
      type: discountCodes.GINGER10.type,
      value: discountCodes.GINGER10.value,
      minimumOrder: discountCodes.GINGER10.minimumOrder,
      startsAt: new Date("2026-01-01"),
      expiresAt: new Date("2027-12-31"),
      isActive: true,
    },
  });
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error("Seed thất bại:", error instanceof Error ? error.message : error);
    await prisma.$disconnect();
    process.exit(1);
  });
