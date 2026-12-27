"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";

export function Footer() {
  const pathname = usePathname();
  const { t } = useTranslation();

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div className="footer-brand">
          <Link href="/" className="brand footer-brand-head">
            <Image
              src="/favicon-optimized.png"
              alt=""
              aria-hidden="true"
              className="brand-logo-img footer-logo-img"
              width={256}
              height={256}
              sizes="44px"
            />
            <span className="brand-name">Rindi Healthy</span>
          </Link>
          <p className="footer-brand-tagline">
            {t.footer.craftBatchNotice}
          </p>
        </div>
        <div>
          <p className="footer-label">{t.footer.quickLinksTitle}</p>
          <Link href="/products">{t.nav.products}</Link>
          <Link href="/customize">{t.nav.customizer}</Link>
          <Link href="/#ingredients">{t.nav.ingredients}</Link>
          <Link href="/#story">{t.nav.story}</Link>
        </div>
        <div>
          <p className="footer-label">{t.footer.supportTitle}</p>
          <Link href="/#faq">{t.home.faq.badge}</Link>
          <Link href="/orders">{t.nav.orders}</Link>
          <a href="tel:0384459924">0384 459 924</a>
        </div>
        <div>
          <p className="footer-label">{t.footer.contactTitle}</p>
          <a
            href="https://zalo.me/0384459924"
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t.zalo.chatWithUs}
          >
            <MessageCircle size={17} /> Zalo 24/7
          </a>
          <div className="footer-lang-row">
            <LanguageSwitcher variant="footer" />
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <p>{t.footer.copyright}</p>
        <p className="footer-bottom-tagline">
          {t.common.tagline}
        </p>
      </div>
    </footer>
  );
}

