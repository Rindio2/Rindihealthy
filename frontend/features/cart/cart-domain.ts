import type { CartItem } from "@/types/cart";

export const MAX_CART_LINES = 20;
export const MAX_ITEM_QUANTITY = 20;

export function addCartItem(items: CartItem[], incoming: CartItem): CartItem[] {
  const existing = items.find((item) => item.id === incoming.id);
  if (!existing) {
    if (items.length >= MAX_CART_LINES) return items;
    return [
      ...items,
      {
        ...incoming,
        quantity: Math.min(MAX_ITEM_QUANTITY, Math.max(1, incoming.quantity)),
      },
    ];
  }
  return items.map((item) =>
    item.id === incoming.id
      ? {
          ...item,
          quantity: Math.min(
            MAX_ITEM_QUANTITY,
            item.quantity + incoming.quantity,
          ),
        }
      : item,
  );
}

export function updateCartItemQuantity(
  items: CartItem[],
  id: string,
  quantity: number,
): CartItem[] {
  if (quantity <= 0) return removeCartItem(items, id);
  return items.map((item) =>
    item.id === id
      ? { ...item, quantity: Math.min(MAX_ITEM_QUANTITY, quantity) }
      : item,
  );
}

export function removeCartItem(items: CartItem[], id: string): CartItem[] {
  return items.filter((item) => item.id !== id);
}
