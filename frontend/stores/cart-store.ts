"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  addCartItem,
  MAX_CART_LINES,
  MAX_ITEM_QUANTITY,
  removeCartItem,
  updateCartItemQuantity,
} from "@/features/cart/cart-domain";
import { repriceCartItem } from "@/lib/pricing";
import type { CartItem } from "@/types/cart";

type CartStore = {
  items: CartItem[];
  discountCode?: string;
  isOpen: boolean;
  toast?: string;
  addItem: (item: CartItem, options?: { openDrawer?: boolean }) => void;
  updateQuantity: (id: string, quantity: number) => void;
  removeItem: (id: string) => void;
  setDiscountCode: (code?: string) => void;
  setOpen: (open: boolean) => void;
  clearCart: () => void;
  refreshCatalogPrices: () => void;
  clearToast: () => void;
};

function sanitizePersistedItems(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (item): item is CartItem =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as CartItem).id === "string" &&
        typeof (item as CartItem).productSlug === "string",
    )
    .slice(0, MAX_CART_LINES)
    .map((item) => {
      const sanitized: CartItem = {
        ...item,
        ingredientSlugs: [
          ...new Set(Array.isArray(item.ingredientSlugs) ? item.ingredientSlugs : []),
        ].slice(0, 5),
        ingredientNames: Array.isArray(item.ingredientNames)
          ? item.ingredientNames.slice(0, 5)
          : [],
        quantity: Math.min(
          MAX_ITEM_QUANTITY,
          Math.max(1, Number.isFinite(item.quantity) ? Math.trunc(item.quantity) : 1),
        ),
        deliveryType: "ONCE",
      };
      try {
        return repriceCartItem(sanitized);
      } catch {
        return sanitized;
      }
    });
}

export const useCartStore = create<CartStore>()(
  persist(
    (set) => ({
      items: [],
      isOpen: false,
      addItem: (item, options) =>
        set((state) => {
          const existing = state.items.find((entry) => entry.id === item.id);
          const atLimit = existing
            ? existing.quantity >= MAX_ITEM_QUANTITY
            : state.items.length >= MAX_CART_LINES;
          return {
            items: addCartItem(state.items, item),
            toast: atLimit
              ? existing
                ? `Mỗi công thức tối đa ${MAX_ITEM_QUANTITY} gói`
                : `Giỏ hàng tối đa ${MAX_CART_LINES} công thức`
              : `${item.recipeName || item.productName} đã vào giỏ`,
            isOpen: options?.openDrawer ? true : state.isOpen,
          };
        }),
      updateQuantity: (id, quantity) =>
        set((state) => ({
          items: updateCartItemQuantity(state.items, id, quantity),
        })),
      removeItem: (id) =>
        set((state) => ({ items: removeCartItem(state.items, id) })),
      setDiscountCode: (discountCode) => set({ discountCode }),
      setOpen: (isOpen) => set({ isOpen }),
      clearCart: () => set({ items: [], discountCode: undefined, isOpen: false }),
      refreshCatalogPrices: () =>
        set((state) => {
          const items = state.items.flatMap((item) => {
            try {
              return [repriceCartItem(item)];
            } catch {
              return [];
            }
          });
          const removedCount = state.items.length - items.length;
          return {
            items,
            toast:
              removedCount > 0
                ? `${removedCount} công thức đã ngừng bán và được bỏ khỏi giỏ`
                : state.toast,
          };
        }),
      clearToast: () => set({ toast: undefined }),
    }),
    {
      name: "ginger-spark-cart",
      storage: createJSONStorage(() => localStorage),
      version: 1,
      migrate: (persistedState) => {
        const state = (persistedState ?? {}) as Partial<CartStore>;
        return {
          ...state,
          items: sanitizePersistedItems(state.items),
        } as CartStore;
      },
      partialize: (state) => ({
        items: state.items,
        discountCode: state.discountCode,
      }),
    },
  ),
);
