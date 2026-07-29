import type { CartItem } from "@/types/cart";

export function recipeToOrderSnapshot(item: CartItem) {
  return {
    recipeName: item.recipeName,
    productSlug: item.productSlug,
    ingredientSlugs: [...item.ingredientSlugs],
    spiceLevel: item.spiceLevel,
    sourLevel: item.sourLevel,
    sweetLevel: item.sweetLevel,
    intensityLevel: item.intensityLevel,
    liquidColor: item.liquidColor,
    bottleCount: item.bottleCount,
    deliveryType: item.deliveryType,
    deliveryDate: item.deliveryDate,
  };
}
