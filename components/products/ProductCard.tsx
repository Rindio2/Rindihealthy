"use client";

import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import { calculateRecipeUnitPrice } from "@/lib/pricing";
import { formatVnd } from "@/lib/utils/format";
import { useCartStore } from "@/stores/cart-store";
import type { Product } from "@/types/catalog";

export function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const addItem = useCartStore((state) => state.addItem);

  function addDefaultPack() {
    const deliveryDate = new Date(Date.now() + 3 * 86_400_000)
      .toISOString()
      .slice(0, 10);
    addItem({
      id: `${product.slug}-default`,
      productSlug: product.slug,
      productName: product.name,
      recipeName: product.name,
      ingredientSlugs: [],
      ingredientNames: [],
      spiceLevel: product.spiceLevel,
      sourLevel: 3,
      sweetLevel: 2,
      intensityLevel: 3,
      liquidColor: product.liquidColor,
      bottleCount: 6,
      quantity: 1,
      deliveryType: "ONCE",
      deliveryDate,
      unitPrice: calculateRecipeUnitPrice({
        productSlug: product.slug,
        ingredientSlugs: [],
        bottleCount: 6,
        deliveryType: "ONCE",
      }),
    });
  }

  return (
    <article className="product-card">
      <div className="product-card-top">
        <span>0{index + 1}</span>
        <Link href={`/products/${product.slug}`} aria-label={`Xem ${product.name}`}>
          <ArrowUpRight />
        </Link>
      </div>
      <Link
        className="product-bottle-wrap"
        href={`/products/${product.slug}`}
        style={{ "--accent": product.accent } as React.CSSProperties}
      >
        <div
          className="product-bottle"
          style={{ "--liquid": product.liquidColor } as React.CSSProperties}
          aria-hidden="true"
        >
          <span className="product-bottle-cap" />
          <span className="product-bottle-label">
            <small>GINGER SPARK</small>
            <b>{product.name}</b>
          </span>
        </div>
      </Link>
      <div className="product-card-copy">
        <p className="product-meta">{product.ingredients.join(" · ")}</p>
        <h3>{product.name}</h3>
        <p>{product.description}</p>
        <div>
          <span>
            từ <strong>{formatVnd(product.basePrice)}</strong> / chai
          </span>
          <button
            className="add-round"
            type="button"
            onClick={addDefaultPack}
            aria-label={`Thêm gói 6 chai ${product.name}`}
          >
            <Plus />
          </button>
        </div>
      </div>
    </article>
  );
}
