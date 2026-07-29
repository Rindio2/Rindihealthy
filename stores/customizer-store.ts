"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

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
  productSlug: "original-fire",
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
      patch: (values) => set(values),
      toggleIngredient: (slug) =>
        set((state) => ({
          ingredientSlugs: state.ingredientSlugs.includes(slug)
            ? state.ingredientSlugs.filter((item) => item !== slug)
            : [...state.ingredientSlugs, slug],
        })),
      reset: () => set(initialState),
    }),
    {
      name: "ginger-spark-customizer",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
