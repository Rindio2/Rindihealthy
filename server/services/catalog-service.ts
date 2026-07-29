import { catalogRepository } from "@/server/repositories/catalog-repository";

export const catalogService = {
  listProducts: () => catalogRepository.listProducts(),
  getProduct: (slug: string) => catalogRepository.findProductBySlug(slug),
  listIngredients: () => catalogRepository.listIngredients(),
  listReviews: () => catalogRepository.listReviews(),
};
