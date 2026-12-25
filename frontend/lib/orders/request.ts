import type { CheckoutInput } from "@/lib/validation/checkout";
import type { CartItem } from "@/types/cart";

export function buildCreateOrderRequest(
  checkout: CheckoutInput,
  items: CartItem[],
) {
  return {
    checkout,
    items: items.map((item) => ({
      id: item.id,
      productSlug: item.productSlug,
      productName: item.productName,
      recipeName: item.recipeName,
      ingredientSlugs: item.ingredientSlugs,
      ingredientNames: item.ingredientNames,
      spiceLevel: item.spiceLevel,
      sourLevel: item.sourLevel,
      sweetLevel: item.sweetLevel,
      intensityLevel: item.intensityLevel,
      liquidColor: item.liquidColor,
      bottleCount: item.bottleCount,
      quantity: item.quantity,
      deliveryType: item.deliveryType,
      deliveryDate: item.deliveryDate,
      unitPrice: item.unitPrice,
    })),
  };
}
