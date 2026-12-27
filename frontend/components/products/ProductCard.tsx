"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { ArrowUpRight, Plus } from "lucide-react";
import { BottleFallback } from "@/components/3d/BottleFallback";
import { ProductBottlePhoto } from "@/components/products/ProductBottlePhoto";
import { MAX_CART_LINES, MAX_ITEM_QUANTITY } from "@/features/cart/cart-domain";
import { calculateRecipeUnitPrice } from "@/lib/pricing";
import { getVietnamDateAfterDays } from "@/lib/utils/date";
import { flyCardToCart } from "@/lib/utils/fly-to-cart";
import { useCartStore } from "@/stores/cart-store";
import { useTranslation } from "@/lib/i18n";
import type { Product } from "@/types/catalog";

const ingredientImageByName: Record<
  string,
  { src: string; photoBackground?: boolean }
> = {
  "Gừng tươi": { src: "/ingredients/rung.avif" },
  "Nghệ tươi": { src: "/ingredients/nghe.avif" },
  "Thơm (Dứa)": { src: "/ingredients/thom.avif" },
  "Mật ong": { src: "/ingredients/matong.avif" },
  "Tiêu đen": {
    src: "/ingredients/tieuden.avif",
    photoBackground: true,
  },
  "Chanh vàng": { src: "/ingredients/chanh.avif" },
  "Bạc hà": { src: "/ingredients/bac-ha.avif" },
  "Cam tươi": { src: "/ingredients/cam.avif" },
  "Cần tây": { src: "/ingredients/can-tay.avif" },
  "Củ dền": { src: "/ingredients/cu-den.webp" },
  "Lá diếp cá": { src: "/ingredients/la-dip-ca.webp" },
  "Táo tươi": { src: "/ingredients/tao.webp" },
  "Lá húng quế": { src: "/ingredients/hung-que.webp" },
};

export function ProductCard({
  product,
  index = 0,
  visual = "fallback",
}: {
  product: Product;
  index?: number;
  visual?: "fallback" | "photo";
}) {
  const { t, formatPrice, language } = useTranslation();
  const addItem = useCartStore((state) => state.addItem);
  const cardRef = useRef<HTMLElement>(null);
  const ingredientVisuals = product.ingredients.flatMap((name) => {
    const visual = ingredientImageByName[name];
    return visual ? [{ name, ...visual }] : [];
  });

  function addDefaultPack() {
    const itemId = `${product.slug}-default`;
    const state = useCartStore.getState();
    const existing = state.items.find((entry) => entry.id === itemId);
    const canAdd = existing
      ? existing.quantity < MAX_ITEM_QUANTITY
      : state.items.length < MAX_CART_LINES;
    const deliveryDate = getVietnamDateAfterDays(3);
    addItem({
      id: itemId,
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
      unitPrice: calculateRecipeUnitPrice(
        {
          productSlug: product.slug,
          ingredientSlugs: [],
          bottleCount: 6,
          deliveryType: "ONCE",
        },
        product.basePrice,
      ),
    });
    if (canAdd) flyCardToCart(cardRef.current);
  }

  return (
    <article className="product-card" ref={cardRef}>
      <div className="product-card-top">
        <span>{String(index + 1).padStart(2, "0")}</span>
        <Link href={`/products/${product.slug}`} aria-label={`${t.common.viewDetails} ${product.name}`}>
          <ArrowUpRight />
        </Link>
      </div>
      <Link
        className="product-bottle-wrap"
        href={`/products/${product.slug}`}
        aria-label={`${t.common.viewDetails} ${product.name}`}
        style={{ "--accent": product.accent } as React.CSSProperties}
      >
        <span className="product-ingredients-backdrop" aria-hidden="true">
          {ingredientVisuals.map((ingredient) => (
            <span
              className={`product-ingredient-visual${
                ingredient.photoBackground ? " has-photo-background" : ""
              }`}
              key={ingredient.name}
            >
              <Image
                src={ingredient.src}
                alt=""
                fill
                sizes="(max-width: 560px) 22vw, (max-width: 1200px) 16vw, 8vw"
                draggable={false}
              />
            </span>
          ))}
        </span>
        <div
          className={`product-bottle-3d${visual === "photo" ? " is-photo" : ""}`}
          aria-hidden="true"
        >
          {visual === "photo" ? (
            <ProductBottlePhoto
              imageUrl={product.imageUrl}
              liquidColor={product.liquidColor}
              alt=""
              sizes="(max-width: 560px) 44vw, (max-width: 1200px) 24vw, 13vw"
            />
          ) : (
            <BottleFallback
              liquidColor={product.liquidColor}
              label="RINDI HEALTHY"
            />
          )}
        </div>
      </Link>
      <div className="product-card-copy">
        <p className="product-meta">{product.ingredients.join(" · ")}</p>
        <h3>{product.name}</h3>
        <p>{product.description}</p>
        <div>
          <span>
            {language === "vi" ? "từ" : "from"} <strong>{formatPrice(product.basePrice)}</strong> / {t.common.bottle}
          </span>
          <button
            className="add-round"
            type="button"
            onClick={addDefaultPack}
            aria-label={`${t.common.addToCart} ${product.name}`}
          >
            <Plus />
          </button>
        </div>
      </div>
    </article>
  );
}
