export type DeliveryType = "ONCE" | "SUBSCRIPTION";

export type CartItem = {
  id: string;
  productSlug: string;
  productName: string;
  recipeName: string;
  ingredientSlugs: string[];
  ingredientNames: string[];
  spiceLevel: number;
  sourLevel: number;
  sweetLevel: number;
  intensityLevel: number;
  liquidColor: string;
  bottleCount: number;
  quantity: number;
  deliveryType: DeliveryType;
  deliveryDate: string;
  unitPrice: number;
};

export type CartTotals = {
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
};
