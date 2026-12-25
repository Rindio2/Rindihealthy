"use client";

import { useLanguageStore } from "@/stores/language-store";
import { useSyncExternalStore } from "react";

const subscribeToHydration = () => () => {};

interface LanguageSwitcherProps {
  variant?: "header" | "footer" | "mobile";
  className?: string;
}

export function LanguageSwitcher({
  variant = "header",
  className = "",
}: LanguageSwitcherProps) {
  const { language, setLanguage } = useLanguageStore();
  const mounted = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );

  if (!mounted) {
    return (
      <div className={`language-switcher ${variant} ${className}`}>
        <span className="lang-btn is-active">
          <span className="lang-flag" aria-hidden="true">🇻🇳</span> VI
        </span>
      </div>
    );
  }

  return (
    <div className={`language-switcher ${variant} ${className}`}>
      <button
        type="button"
        className={`lang-btn ${language === "vi" ? "is-active" : ""}`}
        onClick={() => setLanguage("vi")}
        aria-label="Tiếng Việt"
        aria-pressed={language === "vi"}
      >
        <span className="lang-flag" aria-hidden="true">🇻🇳</span> VI
      </button>
      <button
        type="button"
        className={`lang-btn ${language === "en" ? "is-active" : ""}`}
        onClick={() => setLanguage("en")}
        aria-label="English"
        aria-pressed={language === "en"}
      >
        <span className="lang-flag" aria-hidden="true">🇬🇧</span> EN
      </button>
    </div>
  );
}

