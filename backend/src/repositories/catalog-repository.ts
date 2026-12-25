import crypto from "node:crypto";
import {
  discountCodes,
  ingredients as seedIngredients,
  products as seedProducts,
  reviews as seedReviews,
} from "../data/catalog.js";
import { getDatabase, usesMongoDb } from "../database/client.js";
import type { Ingredient, Product, Review } from "../types/catalog.js";

type Discount = {
  code: string;
  type: "PERCENTAGE" | "FIXED";
  value: number;
  minimumOrder: number;
  startsAt: Date;
  expiresAt?: Date;
  isActive: boolean;
};

interface CatalogRepository {
  listProducts(includeInactive?: boolean): Promise<Product[]>;
  findProductBySlug(slug: string, includeInactive?: boolean): Promise<Product | null>;
  createProduct(data: Omit<Product, "id">): Promise<Product>;
  updateProduct(id: string, data: Partial<Product>): Promise<Product | null>;
  deleteProduct(id: string): Promise<boolean>;
  listIngredients(includeInactive?: boolean): Promise<Ingredient[]>;
  findIngredientBySlug(slug: string, includeInactive?: boolean): Promise<Ingredient | null>;
  createIngredient(data: Omit<Ingredient, "id">): Promise<Ingredient>;
  updateIngredient(id: string, data: Partial<Ingredient>): Promise<Ingredient | null>;
  deleteIngredient(id: string): Promise<boolean>;
  findDiscountByCode(code: string): Promise<Discount | null>;
  listReviews(): Promise<Review[]>;
  findReviewById(id: string): Promise<Review | null>;
  createReview(data: Omit<Review, "id" | "createdAt">): Promise<Review>;
  deleteReview(id: string): Promise<boolean>;
}

const globalCatalog = globalThis as typeof globalThis & {
  __gingerSparkProducts?: Map<string, Product>;
  __gingerSparkIngredients?: Map<string, Ingredient>;
  __gingerSparkReviews?: Map<string, Review>;
};

if (!globalCatalog.__gingerSparkProducts) {
  globalCatalog.__gingerSparkProducts = new Map(
    (usesMongoDb ? [] : seedProducts).map((product) => [product.id, structuredClone(product)]),
  );
}
if (!globalCatalog.__gingerSparkIngredients) {
  globalCatalog.__gingerSparkIngredients = new Map(
    (usesMongoDb ? [] : seedIngredients).map((ingredient) => [ingredient.id, structuredClone(ingredient)]),
  );
}
if (!globalCatalog.__gingerSparkReviews) {
  globalCatalog.__gingerSparkReviews = new Map(
    (usesMongoDb ? [] : seedReviews).map((review) => [review.id, structuredClone(review)]),
  );
}

class MemoryCatalogRepository implements CatalogRepository {
  private readonly products = globalCatalog.__gingerSparkProducts!;
  private readonly ingredients = globalCatalog.__gingerSparkIngredients!;
  private readonly reviews = globalCatalog.__gingerSparkReviews!;

  async listProducts(includeInactive = false) {
    return [...this.products.values()]
      .filter((product) => includeInactive || product.isActive)
      .map((product) => structuredClone(product));
  }

  async findProductBySlug(slug: string, includeInactive = false) {
    const normalized = slug.trim().toLowerCase();
    const product = [...this.products.values()].find(
      (candidate) =>
        candidate.slug.toLowerCase() === normalized &&
        (includeInactive || candidate.isActive),
    );
    return product ? structuredClone(product) : null;
  }

  async createProduct(data: Omit<Product, "id">) {
    const product = { ...structuredClone(data), id: `prod_${crypto.randomUUID()}` };
    this.products.set(product.id, product);
    return structuredClone(product);
  }

  async updateProduct(id: string, data: Partial<Product>) {
    const existing = this.products.get(id);
    if (!existing) return null;
    const updated = { ...existing, ...structuredClone(data), id };
    this.products.set(id, updated);
    return structuredClone(updated);
  }

  async deleteProduct(id: string) {
    const existing = this.products.get(id);
    if (!existing) return false;
    this.products.set(id, { ...existing, isActive: false });
    return true;
  }

  async listIngredients(includeInactive = false) {
    return [...this.ingredients.values()]
      .filter((ingredient) => includeInactive || ingredient.isActive)
      .map((ingredient) => structuredClone(ingredient));
  }

  async findIngredientBySlug(slug: string, includeInactive = false) {
    const normalized = slug.trim().toLowerCase();
    const ingredient = [...this.ingredients.values()].find(
      (candidate) =>
        candidate.slug.toLowerCase() === normalized &&
        (includeInactive || candidate.isActive),
    );
    return ingredient ? structuredClone(ingredient) : null;
  }

  async createIngredient(data: Omit<Ingredient, "id">) {
    const ingredient = { ...structuredClone(data), id: `ing_${crypto.randomUUID()}` };
    this.ingredients.set(ingredient.id, ingredient);
    return structuredClone(ingredient);
  }

  async updateIngredient(id: string, data: Partial<Ingredient>) {
    const existing = this.ingredients.get(id);
    if (!existing) return null;
    const updated = { ...existing, ...structuredClone(data), id };
    this.ingredients.set(id, updated);
    return structuredClone(updated);
  }

  async deleteIngredient(id: string) {
    const existing = this.ingredients.get(id);
    if (!existing) return false;
    this.ingredients.set(id, { ...existing, isActive: false });
    return true;
  }

  async findDiscountByCode(code: string): Promise<Discount | null> {
    if (code.trim().toUpperCase() !== discountCodes.GINGER10.code) return null;
    return {
      code: discountCodes.GINGER10.code,
      type: discountCodes.GINGER10.type,
      value: discountCodes.GINGER10.value,
      minimumOrder: discountCodes.GINGER10.minimumOrder,
      startsAt: new Date("2026-01-01T00:00:00.000Z"),
      expiresAt: new Date("2027-12-31T23:59:59.999Z"),
      isActive: discountCodes.GINGER10.isActive,
    };
  }

  async listReviews() {
    return [...this.reviews.values()]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((review) => structuredClone(review));
  }

  async findReviewById(id: string) {
    const review = this.reviews.get(id);
    return review ? structuredClone(review) : null;
  }

  async createReview(data: Omit<Review, "id" | "createdAt">) {
    const review: Review = {
      ...structuredClone(data),
      id: `rev_${crypto.randomUUID()}`,
      createdAt: new Date().toISOString(),
    };
    this.reviews.set(review.id, review);
    return structuredClone(review);
  }

  async deleteReview(id: string) {
    return this.reviews.delete(id);
  }
}

type ProductDocument = Omit<Product, "id"> & { _id: string };

type IngredientDocument = Omit<Ingredient, "id"> & { _id: string };

type DiscountDocument = {
  _id: string;
  code: string;
  type: Discount["type"];
  value: number;
  minimumOrder: number;
  startsAt: Date;
  expiresAt?: Date | null;
  isActive: boolean;
};

type ReviewDocument = Omit<Review, "id" | "userId" | "createdAt"> & {
  _id: string;
  userId?: string | null;
  createdAt: Date;
};

function mapProduct(product: ProductDocument): Product {
  return {
    id: product._id,
    slug: product.slug,
    name: product.name,
    description: product.description,
    basePrice: product.basePrice,
    imageUrl: product.imageUrl,
    liquidColor: product.liquidColor,
    spiceLevel: product.spiceLevel,
    accent: product.accent,
    ingredients: product.ingredients,
    featured: product.featured,
    isActive: product.isActive,
  };
}

function mapIngredient(ingredient: IngredientDocument): Ingredient {
  return {
    id: ingredient._id,
    slug: ingredient.slug,
    name: ingredient.name,
    description: ingredient.description,
    benefits: ingredient.benefits,
    additionalPrice: ingredient.additionalPrice,
    imageUrl: ingredient.imageUrl,
    accent: ingredient.accent,
    isActive: ingredient.isActive,
  };
}

function mapReview(review: ReviewDocument): Review {
  return {
    id: review._id,
    userId: review.userId ?? undefined,
    userName: review.userName,
    rating: review.rating,
    content: review.content,
    recipeName: review.recipeName,
    isVerified: review.isVerified,
    createdAt: review.createdAt.toISOString(),
  };
}

function mapDiscount(discount: DiscountDocument): Discount {
  return {
    code: discount.code,
    type: discount.type,
    value: discount.value,
    minimumOrder: discount.minimumOrder,
    startsAt: discount.startsAt,
    expiresAt: discount.expiresAt ?? undefined,
    isActive: discount.isActive,
  };
}

class MongoCatalogRepository implements CatalogRepository {
  async listProducts(includeInactive = false) {
    const products = await getDatabase()
      .collection<ProductDocument>("Product")
      .find(includeInactive ? {} : { isActive: true })
      .sort({ featured: -1, name: 1 })
      .toArray();
    return products.map(mapProduct);
  }

  async findProductBySlug(slug: string, includeInactive = false) {
    const product = await getDatabase()
      .collection<ProductDocument>("Product")
      .findOne({
        slug: slug.trim().toLowerCase(),
        ...(includeInactive ? {} : { isActive: true }),
      });
    return product ? mapProduct(product) : null;
  }

  async createProduct(data: Omit<Product, "id">) {
    const product: ProductDocument = {
      ...structuredClone(data),
      _id: `prod_${crypto.randomUUID()}`,
    };
    await getDatabase().collection<ProductDocument>("Product").insertOne(product);
    return mapProduct(product);
  }

  async updateProduct(id: string, data: Partial<Product>) {
    const updates = { ...data };
    delete updates.id;
    const product = await getDatabase()
      .collection<ProductDocument>("Product")
      .findOneAndUpdate(
        { _id: id },
        { $set: updates },
        { returnDocument: "after" },
      );
    return product ? mapProduct(product) : null;
  }

  async deleteProduct(id: string) {
    const result = await getDatabase()
      .collection<ProductDocument>("Product")
      .updateOne({ _id: id }, { $set: { isActive: false } });
    return result.matchedCount > 0;
  }

  async listIngredients(includeInactive = false) {
    const ingredients = await getDatabase()
      .collection<IngredientDocument>("Ingredient")
      .find(includeInactive ? {} : { isActive: true })
      .sort({ name: 1 })
      .toArray();
    return ingredients.map(mapIngredient);
  }

  async findIngredientBySlug(slug: string, includeInactive = false) {
    const ingredient = await getDatabase()
      .collection<IngredientDocument>("Ingredient")
      .findOne({
        slug: slug.trim().toLowerCase(),
        ...(includeInactive ? {} : { isActive: true }),
      });
    return ingredient ? mapIngredient(ingredient) : null;
  }

  async createIngredient(data: Omit<Ingredient, "id">) {
    const ingredient: IngredientDocument = {
      ...structuredClone(data),
      _id: `ing_${crypto.randomUUID()}`,
    };
    await getDatabase()
      .collection<IngredientDocument>("Ingredient")
      .insertOne(ingredient);
    return mapIngredient(ingredient);
  }

  async updateIngredient(id: string, data: Partial<Ingredient>) {
    const updates = { ...data };
    delete updates.id;
    const ingredient = await getDatabase()
      .collection<IngredientDocument>("Ingredient")
      .findOneAndUpdate(
        { _id: id },
        { $set: updates },
        { returnDocument: "after" },
      );
    return ingredient ? mapIngredient(ingredient) : null;
  }

  async deleteIngredient(id: string) {
    const result = await getDatabase()
      .collection<IngredientDocument>("Ingredient")
      .updateOne({ _id: id }, { $set: { isActive: false } });
    return result.matchedCount > 0;
  }

  async findDiscountByCode(code: string) {
    const discount = await getDatabase()
      .collection<DiscountDocument>("DiscountCode")
      .findOne({ code: code.trim().toUpperCase() });
    return discount ? mapDiscount(discount) : null;
  }

  async listReviews() {
    const reviews = await getDatabase()
      .collection<ReviewDocument>("Review")
      .find()
      .sort({ createdAt: -1 })
      .limit(500)
      .toArray();
    return reviews.map(mapReview);
  }

  async findReviewById(id: string) {
    const review = await getDatabase()
      .collection<ReviewDocument>("Review")
      .findOne({ _id: id });
    return review ? mapReview(review) : null;
  }

  async createReview(data: Omit<Review, "id" | "createdAt">) {
    const review: ReviewDocument = {
      ...structuredClone(data),
      _id: `rev_${crypto.randomUUID()}`,
      createdAt: new Date(),
    };
    await getDatabase().collection<ReviewDocument>("Review").insertOne(review);
    return mapReview(review);
  }

  async deleteReview(id: string) {
    const result = await getDatabase()
      .collection<ReviewDocument>("Review")
      .deleteOne({ _id: id });
    return result.deletedCount > 0;
  }
}

export const catalogRepository: CatalogRepository = usesMongoDb
  ? new MongoCatalogRepository()
  : new MemoryCatalogRepository();
