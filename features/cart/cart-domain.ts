import type { CartItem } from "@/types/cart";

export function addCartItem(items: CartItem[], incoming: CartItem): CartItem[] {
  const existing = items.find((item) => item.id === incoming.id);
  if (!existing) return [...items, incoming];
  return items.map((item) =>
    item.id === incoming.id
      ? { ...item, quantity: item.quantity + incoming.quantity }
      : item,
  );
}

export function updateCartItemQuantity(
  items: CartItem[],
  id: string,
  quantity: number,
): CartItem[] {
  if (quantity <= 0) return removeCartItem(items, id);
  return items.map((item) => (item.id === id ? { ...item, quantity } : item));
}

export function removeCartItem(items: CartItem[], id: string): CartItem[] {
  return items.filter((item) => item.id !== id);
}
