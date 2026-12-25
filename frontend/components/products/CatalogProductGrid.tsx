"use client";

import { ProductCard } from "@/components/products/ProductCard";
import { useTranslation } from "@/lib/i18n";
import type { Product } from "@/types/catalog";

export function CatalogProductGrid({ products }: { products: Product[] }) {
  const { t, language } = useTranslation();
  const activeProducts = products.filter((p) => p.isActive);

  return (
    <>
      <section className="catalog-hero">
        <span className="eyebrow">{language === "vi" ? "Bộ sưu tập 2026" : "2026 Collection"}</span>
        <h1>{t.products.title}</h1>
        <p>{t.products.subtitle}</p>
      </section>
      <section className="catalog-grid">
        {activeProducts.map((product, index) => (
          <ProductCard product={product} index={index} key={product.id} />
        ))}
      </section>
    </>
  );
}
