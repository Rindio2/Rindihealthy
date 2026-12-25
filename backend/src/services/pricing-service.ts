import {
  FREE_SHIPPING_THRESHOLD,
  SHIPPING_FEE,
} from "../lib/pricing/index.js";
import { HttpError } from "../lib/http/errors.js";
import { catalogRepository } from "../repositories/catalog-repository.js";
import { catalogService } from "./catalog-service.js";
import type { CartItem, CartTotals, DeliveryType } from "../types/cart.js";

type RecipePriceInput = {
  productSlug: string;
  ingredientSlugs: string[];
  bottleCount: number;
  deliveryType: DeliveryType;
};

function normalizedUniqueSlugs(slugs: string[]) {
  const normalized = slugs.map((slug) => slug.trim().toLowerCase());
  if (new Set(normalized).size !== normalized.length) {
    throw new HttpError(400, "Một nguyên liệu không thể được chọn nhiều lần.");
  }
  return normalized;
}

class PricingService {
  async priceRecipe(input: RecipePriceInput) {
    const ingredientSlugs = normalizedUniqueSlugs(input.ingredientSlugs);
    const [product, ...ingredients] = await Promise.all([
      catalogService.getProduct(input.productSlug),
      ...ingredientSlugs.map((slug) => catalogService.getIngredient(slug)),
    ]);
    if (!product) throw new HttpError(400, "Sản phẩm không tồn tại hoặc đã ngừng bán.");
    if (ingredients.some((ingredient) => !ingredient)) {
      throw new HttpError(400, "Nguyên liệu không tồn tại hoặc đã ngừng bán.");
    }
    if (product.basePrice < 0 || ingredients.some((ingredient) => ingredient!.additionalPrice < 0)) {
      throw new HttpError(500, "Cấu hình giá sản phẩm chưa hợp lệ.");
    }

    const addOnPerBottle = ingredients.reduce(
      (total, ingredient) => total + (ingredient?.additionalPrice ?? 0),
      0,
    );
    const packPrice = (product.basePrice + addOnPerBottle) * input.bottleCount;
    const unitPrice = packPrice;
    if (!Number.isSafeInteger(unitPrice) || unitPrice < 0 || unitPrice > 2_000_000_000) {
      throw new HttpError(400, "Không thể tính giá cho cấu hình này.");
    }
    return { product, ingredients: ingredients.map((ingredient) => ingredient!), unitPrice };
  }

  async repriceCartItem(item: CartItem): Promise<CartItem> {
    const priced = await this.priceRecipe(item);
    return {
      ...item,
      productSlug: priced.product.slug,
      productName: priced.product.name,
      ingredientSlugs: priced.ingredients.map((ingredient) => ingredient.slug),
      ingredientNames: priced.ingredients.map((ingredient) => ingredient.name),
      unitPrice: priced.unitPrice,
    };
  }

  async calculateTotals(
    items: Pick<CartItem, "unitPrice" | "quantity">[],
    discountCode?: string,
  ): Promise<CartTotals> {
    const subtotal = items.reduce(
      (total, item) => total + item.unitPrice * item.quantity,
      0,
    );
    const hasInvalidLine = items.some(
      (item) => item.unitPrice * item.quantity > 2_000_000_000,
    );
    if (!Number.isSafeInteger(subtotal) || subtotal <= 0 || subtotal > 2_000_000_000 || hasInvalidLine) {
      throw new HttpError(400, "Tổng giá trị giỏ hàng không hợp lệ.");
    }

    let discount = 0;
    if (discountCode?.trim()) {
      const code = await catalogRepository.findDiscountByCode(discountCode);
      const now = new Date();
      if (
        !code ||
        !code.isActive ||
        code.startsAt > now ||
        (code.expiresAt && code.expiresAt < now)
      ) {
        throw new HttpError(400, "Mã giảm giá không tồn tại hoặc đã hết hạn.");
      }
      if (subtotal < code.minimumOrder) {
        throw new HttpError(400, "Đơn hàng chưa đạt giá trị tối thiểu của mã giảm giá.");
      }
      if (code.value < 0) throw new HttpError(500, "Cấu hình mã giảm giá chưa hợp lệ.");
      discount =
        code.type === "PERCENTAGE"
          ? Math.round((subtotal * Math.min(100, code.value)) / 100)
          : Math.min(subtotal, code.value);
    }

    const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
    return {
      subtotal,
      discount,
      shippingFee,
      total: subtotal - discount + shippingFee,
    };
  }

  async validateDiscount(code: string, subtotal: number) {
    const discount = await catalogRepository.findDiscountByCode(code);
    const now = new Date();
    if (
      !discount ||
      !discount.isActive ||
      discount.startsAt > now ||
      (discount.expiresAt && discount.expiresAt < now)
    ) {
      throw new HttpError(404, "Mã giảm giá không tồn tại hoặc đã hết hạn.");
    }
    if (subtotal < discount.minimumOrder) {
      throw new HttpError(400, "Đơn hàng chưa đạt giá trị tối thiểu của mã giảm giá.");
    }
    if (discount.value < 0) throw new HttpError(500, "Cấu hình mã giảm giá chưa hợp lệ.");
    const amount =
      discount.type === "PERCENTAGE"
        ? Math.round((subtotal * Math.min(100, discount.value)) / 100)
        : Math.min(subtotal, discount.value);
    return { code: discount.code, amount };
  }
}

export const pricingService = new PricingService();
