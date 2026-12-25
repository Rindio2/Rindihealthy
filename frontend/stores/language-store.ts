"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Language } from "@/lib/i18n/types";

interface LanguageState {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
}

export const useLanguageStore = create<LanguageState>()(
  persist(
    (set) => ({
      language: "vi",
      setLanguage: (language: Language) => {
        if (typeof document !== "undefined") {
          document.documentElement.lang = language;
          document.cookie = `NEXT_LOCALE=${language}; path=/; max-age=31536000; SameSite=Lax`;
        }
        set({ language });
      },
      toggleLanguage: () => {
        set((state) => {
          const nextLang: Language = state.language === "vi" ? "en" : "vi";
          if (typeof document !== "undefined") {
            document.documentElement.lang = nextLang;
            document.cookie = `NEXT_LOCALE=${nextLang}; path=/; max-age=31536000; SameSite=Lax`;
          }
          return { language: nextLang };
        });
      },
    }),
    {
      name: "rindi-language",
      storage: createJSONStorage(() =>
        typeof window !== "undefined"
          ? window.localStorage
          : {
              getItem: () => null,
              setItem: () => {},
              removeItem: () => {},
            }
      ),
    }
  )
);
