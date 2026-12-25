"use client";

import { create } from "zustand";
import {
  products as seedProducts,
  ingredients as seedIngredients,
  setCatalogProducts,
  setCatalogIngredients,
} from "@/data/catalog";
import type { Product, Ingredient } from "@/types/catalog";
import { useCartStore } from "@/stores/cart-store";

interface CatalogState {
  products: Product[];
  ingredients: Ingredient[];
  isLoading: boolean;
  fetchCatalog: () => Promise<void>;
  updateProductLocally: (id: string, updates: Partial<Product>) => void;
}

export const useCatalogStore = create<CatalogState>((set, get) => ({
  products: seedProducts,
  ingredients: seedIngredients,
  isLoading: false,

  fetchCatalog: async () => {
    if (get().isLoading) return;
    try {
      set({ isLoading: true });
      const [resProd, resIng] = await Promise.all([
        fetch("/api/products"),
        fetch("/api/ingredients"),
      ]);

      let productsLoaded = false;
      let ingredientsLoaded = false;
      if (resProd.ok) {
        const prodData = await resProd.json();
        if (prodData.ok && Array.isArray(prodData.data)) {
          setCatalogProducts(prodData.data);
          set({ products: prodData.data });
          productsLoaded = true;
        }
      }

      if (resIng.ok) {
        const ingData = await resIng.json();
        if (ingData.ok && Array.isArray(ingData.data)) {
          setCatalogIngredients(ingData.data);
          set({ ingredients: ingData.data });
          ingredientsLoaded = true;
        }
      }
      if (productsLoaded && ingredientsLoaded) {
        useCartStore.getState().refreshCatalogPrices();
      }
    } catch {
      // ignore
    } finally {
      set({ isLoading: false });
    }
  },

  updateProductLocally: (id, updates) => {
    set((state) => {
      const newProducts = state.products.map((p) =>
        p.id === id ? { ...p, ...updates } : p,
      );
      setCatalogProducts(newProducts);
      return { products: newProducts };
    });
  },
}));
