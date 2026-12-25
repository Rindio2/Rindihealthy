import { discountCodes, getIngredientBySlug, getProductBySlug } from "@/data/catalog";
import type { CartItem, CartTotals, DeliveryType } from "@/types/cart";

export const SHIPPING_FEE = 30000;
export const FREE_SHIPPING_THRESHOLD = 450000;

type PriceRecipeInput = {
  productSlug: string;
  ingredientSlugs: string[];
  bottleCount: number;
  deliveryType: DeliveryType;
};

export function calculateRecipeUnitPrice(
  input: PriceRecipeInput,
  customBasePrice?: number,
): number {
  const product = getProductBySlug(input.productSlug);
  const basePrice = customBasePrice ?? product?.basePrice ?? 15000;
  const bottleCount =
    Number.isInteger(input.bottleCount) && input.bottleCount >= 1
      ? input.bottleCount
      : 6;

  const addOnPerBottle = (input.ingredientSlugs || []).reduce((total, slug) => {
    const ingredient = getIngredientBySlug(slug);
    return total + (ingredient ? ingredient.additionalPrice : 0);
  }, 0);

  const packPrice = (basePrice + addOnPerBottle) * bottleCount;
  return packPrice;
}

export function calculateCartTotals(
  items: Pick<CartItem, "unitPrice" | "quantity">[],
  discountCode?: string,
): CartTotals {
  const subtotal = items.reduce(
    (total, item) => total + item.unitPrice * item.quantity,
    0,
  );

  const normalizedCode = discountCode?.trim().toUpperCase();
  const code =
    normalizedCode === discountCodes.GINGER10.code
      ? discountCodes.GINGER10
      : undefined;
  const discount =
    code?.isActive && subtotal >= code.minimumOrder
      ? Math.round((subtotal * code.value) / 100)
      : 0;
  const shippingFee =
    subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;

  return {
    subtotal,
    discount,
    shippingFee,
    total: Math.max(0, subtotal - discount + shippingFee),
  };
}

export function repriceCartItem(item: CartItem): CartItem {
  return {
    ...item,
    unitPrice: calculateRecipeUnitPrice({
      productSlug: item.productSlug,
      ingredientSlugs: item.ingredientSlugs,
      bottleCount: item.bottleCount,
      deliveryType: item.deliveryType,
    }),
  };
}
