"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, Flame, Leaf, Sparkles } from "lucide-react";
import { ProductBottlePhoto } from "@/components/products/ProductBottlePhoto";
import { useTranslation } from "@/lib/i18n";
import type { Product } from "@/types/catalog";

export function ProductDetailContent({ initialProduct }: { initialProduct: Product }) {
  const { t, formatPrice, language } = useTranslation();
  const product = initialProduct;

  return (
    <main className="product-detail">
      <Link className="text-link detail-back" href="/products">
        <ArrowLeft size={17} /> {t.products.allCategories}
      </Link>
      <section className="detail-shell">
        <div
          className="detail-visual"
          style={{ "--accent": product.accent } as React.CSSProperties}
        >
          <span className="detail-number">
            GINGER SPARK / {product.slug.toUpperCase()}
          </span>
          <ProductBottlePhoto
            className="detail-product-photo"
            imageUrl={product.imageUrl}
            liquidColor={product.liquidColor}
            alt={`${t.common.bottle} ${product.name}`}
            sizes="(max-width: 560px) 82vw, (max-width: 900px) 54vw, 34vw"
            priority
          />
        </div>
        <div className="detail-copy">
          <span className="eyebrow">{language === "vi" ? "Công thức nền" : "Base Formula"}</span>
          <h1>{product.name}</h1>
          <p className="detail-description">{product.description}</p>
          <div className="detail-notes">
            <div>
              <Flame />
              <span>
                {t.common.spiceLevel}<strong>{product.spiceLevel}/5</strong>
              </span>
            </div>
            <div>
              <Leaf />
              <span>
                {t.products.ingredientsTitle}<strong>{product.ingredients.join(", ")}</strong>
              </span>
            </div>
            <div>
              <Sparkles />
              <span>
                {language === "vi" ? "Giá từ" : "From"}<strong>{formatPrice(product.basePrice)} / {t.common.bottle}</strong>
              </span>
            </div>
          </div>
          <Link
            className="button button-orange"
            href={`/customize?base=${product.slug}`}
          >
            {language === "vi" ? "Tùy chỉnh công thức này" : "Customize this recipe"} <ArrowRight size={18} />
          </Link>
          <p className="detail-disclaimer">
            {language === "vi"
              ? "Hương vị mô tả mang tính cảm quan. Sản phẩm là thực phẩm, không phải thuốc."
              : "Flavor notes are sensory descriptions. Food product, not intended as medicine."}
          </p>
        </div>
      </section>
    </main>
  );
}
