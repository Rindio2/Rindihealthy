import { catalogRepository } from "../repositories/catalog-repository.js";
import type { Ingredient, Product, Review } from "../types/catalog.js";

const CATALOG_CACHE_TTL_MS = 60_000;

type CacheEntry<T> = {
  data: T;
  expiresAt: number;
};

const productCache = new Map<boolean, CacheEntry<Product[]>>();
const ingredientCache = new Map<boolean, CacheEntry<Ingredient[]>>();
const pendingProducts = new Map<boolean, Promise<Product[]>>();
const pendingIngredients = new Map<boolean, Promise<Ingredient[]>>();

function clearProductCache() {
  productCache.clear();
  pendingProducts.clear();
}

function clearIngredientCache() {
  ingredientCache.clear();
  pendingIngredients.clear();
}

export function invalidateCatalogCache() {
  clearProductCache();
  clearIngredientCache();
}

async function getCachedProducts(includeInactive = false): Promise<Product[]> {
  const now = Date.now();
  const cached = productCache.get(includeInactive);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  const inflight = pendingProducts.get(includeInactive);
  if (inflight) return inflight;

  const promise = catalogRepository
    .listProducts(includeInactive)
    .then((data) => {
      productCache.set(includeInactive, {
        data,
        expiresAt: Date.now() + CATALOG_CACHE_TTL_MS,
      });
      return data;
    })
    .finally(() => {
      pendingProducts.delete(includeInactive);
    });

  pendingProducts.set(includeInactive, promise);
  return promise;
}

async function getCachedIngredients(
  includeInactive = false,
): Promise<Ingredient[]> {
  const now = Date.now();
  const cached = ingredientCache.get(includeInactive);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  const inflight = pendingIngredients.get(includeInactive);
  if (inflight) return inflight;

  const promise = catalogRepository
    .listIngredients(includeInactive)
    .then((data) => {
      ingredientCache.set(includeInactive, {
        data,
        expiresAt: Date.now() + CATALOG_CACHE_TTL_MS,
      });
      return data;
    })
    .finally(() => {
      pendingIngredients.delete(includeInactive);
    });

  pendingIngredients.set(includeInactive, promise);
  return promise;
}

export const catalogService = {
  listProducts: (includeInactive = false) => getCachedProducts(includeInactive),
  getProduct: async (slug: string) => {
    const normalized = slug.trim().toLowerCase();
    const products = await getCachedProducts(false);
    return products.find((product) => product.slug.toLowerCase() === normalized) ?? null;
  },
  createProduct: async (data: Omit<Product, "id">) => {
    const created = await catalogRepository.createProduct(data);
    clearProductCache();
    return created;
  },
  updateProduct: async (id: string, data: Partial<Product>) => {
    const updated = await catalogRepository.updateProduct(id, data);
    clearProductCache();
    return updated;
  },
  deleteProduct: async (id: string) => {
    const deleted = await catalogRepository.deleteProduct(id);
    clearProductCache();
    return deleted;
  },

  listIngredients: (includeInactive = false) =>
    getCachedIngredients(includeInactive),
  getIngredient: async (slug: string) => {
    const normalized = slug.trim().toLowerCase();
    const ingredients = await getCachedIngredients(false);
    return (
      ingredients.find(
        (ingredient) => ingredient.slug.toLowerCase() === normalized,
      ) ?? null
    );
  },
  createIngredient: async (data: Omit<Ingredient, "id">) => {
    const created = await catalogRepository.createIngredient(data);
    clearIngredientCache();
    return created;
  },
  updateIngredient: async (id: string, data: Partial<Ingredient>) => {
    const updated = await catalogRepository.updateIngredient(id, data);
    clearIngredientCache();
    return updated;
  },
  deleteIngredient: async (id: string) => {
    const deleted = await catalogRepository.deleteIngredient(id);
    clearIngredientCache();
    return deleted;
  },

  listReviews: () => catalogRepository.listReviews(),
  getReview: (id: string) => catalogRepository.findReviewById(id),
  createReview: (data: Omit<Review, "id" | "createdAt">) =>
    catalogRepository.createReview(data),
  deleteReview: (id: string) => catalogRepository.deleteReview(id),
};
