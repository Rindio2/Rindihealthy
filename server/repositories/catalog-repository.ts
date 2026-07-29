import { ingredients, products, reviews } from "@/data/catalog";
import type { Ingredient, Product, Review } from "@/types/catalog";

export interface CatalogRepository {
  listProducts(): Promise<Product[]>;
  findProductBySlug(slug: string): Promise<Product | null>;
  listIngredients(): Promise<Ingredient[]>;
  listReviews(): Promise<Review[]>;
}

export class DemoCatalogRepository implements CatalogRepository {
  async listProducts() {
    return products.filter((product) => product.isActive);
  }

  async findProductBySlug(slug: string) {
    return (
      products.find(
        (product) => product.slug === slug && product.isActive,
      ) ?? null
    );
  }

  async listIngredients() {
    return ingredients.filter((ingredient) => ingredient.isActive);
  }

  async listReviews() {
    return reviews;
  }
}

export const catalogRepository = new DemoCatalogRepository();
