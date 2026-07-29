import { discountCodes, getIngredientBySlug, getProductBySlug } from "@/data/catalog";
import type { CartItem, CartTotals, DeliveryType } from "@/types/cart";

export const SHIPPING_FEE = 30000;
export const FREE_SHIPPING_THRESHOLD = 450000;
export const SUBSCRIPTION_DISCOUNT_PERCENT = 8;

type PriceRecipeInput = {
  productSlug: string;
  ingredientSlugs: string[];
  bottleCount: number;
  deliveryType: DeliveryType;
};

export function calculateRecipeUnitPrice(input: PriceRecipeInput): number {
  const product = getProductBySlug(input.productSlug);
  if (!product) throw new Error("Sản phẩm không tồn tại.");
  if (!Number.isInteger(input.bottleCount) || input.bottleCount < 1) {
    throw new Error("Số chai không hợp lệ.");
  }

  const addOnPerBottle = input.ingredientSlugs.reduce((total, slug) => {
    const ingredient = getIngredientBySlug(slug);
    if (!ingredient) throw new Error("Nguyên liệu không tồn tại.");
    return total + ingredient.additionalPrice;
  }, 0);

  const packPrice = (product.basePrice + addOnPerBottle) * input.bottleCount;
  if (input.deliveryType === "SUBSCRIPTION") {
    return Math.round(packPrice * (1 - SUBSCRIPTION_DISCOUNT_PERCENT / 100));
  }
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
