import "server-only";

import { cache } from "react";
import { ingredients as fallbackIngredients, products as fallbackProducts } from "@/data/catalog";
import { getInternalApiUrl } from "@/lib/config/internal-api";
import type { Ingredient, Product } from "@/types/catalog";

type ApiEnvelope<T> = {
  ok?: boolean;
  data?: T;
};

async function fetchCatalogList<T>(path: string, fallback: T[]): Promise<T[]> {
  try {
    const response = await fetch(`${getInternalApiUrl()}${path}`, {
      headers: { accept: "application/json" },
      next: { revalidate: 60, tags: ["catalog"] },
      signal: AbortSignal.timeout(3_000),
    });
    if (!response.ok) return fallback;

    const payload = (await response.json()) as ApiEnvelope<T[]>;
    return payload.ok && Array.isArray(payload.data) ? payload.data : fallback;
  } catch {
    return fallback;
  }
}

export const getCatalogProducts = cache(() =>
  fetchCatalogList<Product>("/api/products", fallbackProducts),
);

export const getCatalogIngredients = cache(() =>
  fetchCatalogList<Ingredient>("/api/ingredients", fallbackIngredients),
);

export const getCatalogProductBySlug = cache(async (slug: string) => {
  const catalog = await getCatalogProducts();
  return catalog.find((product) => product.slug === slug && product.isActive);
});
