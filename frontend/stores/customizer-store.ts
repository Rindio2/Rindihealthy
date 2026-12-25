"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export const MAX_CUSTOM_INGREDIENTS = 5;

function sanitizeIngredientSlugs(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((slug): slug is string => typeof slug === "string"))]
    .slice(0, MAX_CUSTOM_INGREDIENTS);
}

type CustomizerState = {
  step: number;
  productSlug: string;
  spiceLevel: number;
  sourLevel: number;
  sweetLevel: number;
  intensityLevel: number;
  ingredientSlugs: string[];
  bottleCount: number;
  deliveryType: "ONCE" | "SUBSCRIPTION";
  deliveryDate: string;
  recipeName: string;
  setStep: (step: number) => void;
  patch: (values: Partial<Omit<CustomizerState, "patch" | "setStep" | "toggleIngredient" | "reset">>) => void;
  toggleIngredient: (slug: string) => void;
  reset: () => void;
};

const initialState = {
  step: 1,
  productSlug: "original-citrus",
  spiceLevel: 3,
  sourLevel: 3,
  sweetLevel: 2,
  intensityLevel: 3,
  ingredientSlugs: [] as string[],
  bottleCount: 6,
  deliveryType: "ONCE" as const,
  deliveryDate: "",
  recipeName: "",
};

export const useCustomizerStore = create<CustomizerState>()(
  persist(
    (set) => ({
      ...initialState,
      setStep: (step) => set({ step: Math.min(5, Math.max(1, step)) }),
      patch: (values) =>
        set({
          ...values,
          ...(values.ingredientSlugs
            ? { ingredientSlugs: sanitizeIngredientSlugs(values.ingredientSlugs) }
            : {}),
          ...(values.deliveryType ? { deliveryType: "ONCE" as const } : {}),
        }),
      toggleIngredient: (slug) =>
        set((state) => {
          if (state.ingredientSlugs.includes(slug)) {
            return {
              ingredientSlugs: state.ingredientSlugs.filter(
                (item) => item !== slug,
              ),
            };
          }
          if (state.ingredientSlugs.length >= MAX_CUSTOM_INGREDIENTS) {
            return state;
          }
          return { ingredientSlugs: [...state.ingredientSlugs, slug] };
        }),
      reset: () => set(initialState),
    }),
    {
      name: "ginger-spark-customizer",
      storage: createJSONStorage(() => localStorage),
      version: 1,
      migrate: (persistedState) => {
        const state = (persistedState ?? {}) as Partial<CustomizerState>;
        const safeSlug =
          state.productSlug === "original-fire" || !state.productSlug
            ? "original-citrus"
            : state.productSlug;
        return {
          ...state,
          productSlug: safeSlug,
          ingredientSlugs: sanitizeIngredientSlugs(state.ingredientSlugs),
          deliveryType: "ONCE",
        } as CustomizerState;
      },
    },
  ),
);
