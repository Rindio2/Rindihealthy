"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  addCartItem,
  removeCartItem,
  updateCartItemQuantity,
} from "@/features/cart/cart-domain";
import type { CartItem } from "@/types/cart";

type CartStore = {
  items: CartItem[];
  discountCode?: string;
  isOpen: boolean;
  toast?: string;
  addItem: (item: CartItem) => void;
  updateQuantity: (id: string, quantity: number) => void;
  removeItem: (id: string) => void;
  setDiscountCode: (code?: string) => void;
  setOpen: (open: boolean) => void;
  clearCart: () => void;
  clearToast: () => void;
};

export const useCartStore = create<CartStore>()(
  persist(
    (set) => ({
      items: [],
      isOpen: false,
      addItem: (item) =>
        set((state) => ({
          items: addCartItem(state.items, item),
          toast: `${item.recipeName || item.productName} đã vào giỏ`,
          isOpen: true,
        })),
      updateQuantity: (id, quantity) =>
        set((state) => ({
          items: updateCartItemQuantity(state.items, id, quantity),
        })),
      removeItem: (id) =>
        set((state) => ({ items: removeCartItem(state.items, id) })),
      setDiscountCode: (discountCode) => set({ discountCode }),
      setOpen: (isOpen) => set({ isOpen }),
      clearCart: () => set({ items: [], discountCode: undefined, isOpen: false }),
      clearToast: () => set({ toast: undefined }),
    }),
    {
      name: "ginger-spark-cart",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        items: state.items,
        discountCode: state.discountCode,
      }),
    },
  ),
);
