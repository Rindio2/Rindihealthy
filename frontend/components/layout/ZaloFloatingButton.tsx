"use client";

import { usePathname } from "next/navigation";
import { useTranslation } from "@/lib/i18n";

export function ZaloFloatingButton() {
  const pathname = usePathname();
  const { t } = useTranslation();

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <aside className="zalo-floating-container" aria-label={t.zalo.consultation}>
      <a
        href="https://zalo.me/0384459924"
        target="_blank"
        rel="noopener noreferrer"
        className="zalo-floating-btn"
        aria-label={t.zalo.chatWithUs}
      >
        <span className="zalo-pulse-ring" aria-hidden="true" />
        <span className="zalo-icon-wrapper" aria-hidden="true">
          <span className="zalo-local-mark">Zalo</span>
        </span>
        <span className="zalo-tooltip">{t.zalo.consultation}</span>
      </a>
    </aside>
  );
}
