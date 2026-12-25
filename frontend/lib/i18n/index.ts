"use client";

import { useLanguageStore } from "@/stores/language-store";
import { vi } from "./locales/vi";
import { en } from "./locales/en";
import type { Language, TranslationDictionary } from "./types";

const dictionaries: Record<Language, TranslationDictionary> = {
  vi,
  en,
};

const vndFormatter = new Intl.NumberFormat("vi-VN");

export function formatPrice(amount: number): string {
  return `${vndFormatter.format(amount)} ₫`;
}

export function formatDate(
  date: string | Date | number,
  lang: Language = "vi"
): string {
  const dateObj = typeof date === "object" ? date : new Date(date);
  if (isNaN(dateObj.getTime())) return "";

  if (lang === "en") {
    return dateObj.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }
  return dateObj.toLocaleDateString("vi-VN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

export function useTranslation() {
  const language = useLanguageStore((state) => state.language);
  const setLanguage = useLanguageStore((state) => state.setLanguage);
  const toggleLanguage = useLanguageStore((state) => state.toggleLanguage);
  const t = dictionaries[language] || dictionaries.vi;

  return {
    language,
    setLanguage,
    toggleLanguage,
    t,
    formatPrice,
    formatDate: (date: string | Date | number) => formatDate(date, language),
  };
}

export type { Language, TranslationDictionary } from "./types";
