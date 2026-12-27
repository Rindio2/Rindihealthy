"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { calculateRecipeUnitPrice } from "@/lib/pricing";
import { getVietnamDateAfterDays } from "@/lib/utils/date";
import { flyCardToCart } from "@/lib/utils/fly-to-cart";
import { useCartStore } from "@/stores/cart-store";
import { useCatalogStore } from "@/stores/catalog-store";
import { useTranslation } from "@/lib/i18n";
import type { Ingredient, Product } from "@/types/catalog";

type PersonaLevel = "beginner" | "intermediate";

export function QuickQuiz({
  initialProducts,
  initialIngredients,
}: {
  initialProducts?: Product[];
  initialIngredients?: Ingredient[];
} = {}) {
  const { t, formatPrice, language } = useTranslation();
  const [selectedLevel, setSelectedLevel] = useState<PersonaLevel>("beginner");
  const [selectedChip, setSelectedChip] = useState<string | null>(null);
  const [addedNotice, setAddedNotice] = useState(false);
  const addedNoticeTimerRef = useRef<number | null>(null);
  const recCardRef = useRef<HTMLDivElement>(null);
  const addItem = useCartStore((state) => state.addItem);
  const storeProducts = useCatalogStore((state) => state.products);
  const storeIngredients = useCatalogStore((state) => state.ingredients);
  const fetchCatalog = useCatalogStore((state) => state.fetchCatalog);
  const products = initialProducts?.length ? initialProducts : storeProducts;
  const ingredients = initialIngredients?.length
    ? initialIngredients
    : storeIngredients;

  const personas = language === "vi" ? [
    {
      id: "beginner" as PersonaLevel,
      levelLabel: "Cấp độ 1 · Mới bắt đầu",
      title: "Mát lành · Dễ làm quen",
      badgeColor: "#16A34A",
      recipeSlug: "original-citrus",
      recipeName: "Original Citrus (Dịu nhẹ)",
      formula: "Gừng già, Nghệ tươi mix Cam mọng, Thơm (Dứa) & Cần tây",
      ingredientsList: [
        { name: "Gừng già (nhẹ)", img: "/ingredients/rung.avif" },
        { name: "Nghệ tươi", img: "/ingredients/nghe.avif" },
        { name: "Thơm (Dứa)", img: "/ingredients/thom.avif" },
        { name: "Cam & Cần tây", img: "/ingredients/chanh.avif" },
      ],
      description:
        "Vị cay nhẹ, cân bằng với vị chua ngọt từ dứa, cam và cần tây. Một lựa chọn dễ làm quen khi mới thử ginger shot.",
      spiceLevel: 2,
      spiceText: "2/5 · Êm dịu",
      easeText: "5/5 · Rất dễ uống",
      benefitHighlight: "Cung cấp Vitamin C & Enzyme Bromelain hỗ trợ tiêu hóa êm dịu, tăng cường hàng rào miễn dịch",
      liquidColor: "#FBBF24",
      suggestedAddons: ["thom", "mat-ong"],
      highlightTag: "Phù hợp nhất cho người mới",
    },
    {
      id: "intermediate" as PersonaLevel,
      levelLabel: "Cấp độ 2 · Từ 2-3 tuần",
      title: "Đậm đà · Kích hoạt năng lượng",
      badgeColor: "#D97706",
      recipeSlug: "golden-shot",
      recipeName: "Golden Shot (Cân bằng)",
      formula: "Tăng nồng độ Gừng già + Nghệ tươi, kết hợp Tiêu đen & Chanh vàng",
      ingredientsList: [
        { name: "Gừng già (tăng cường)", img: "/ingredients/rung.avif" },
        { name: "Nghệ tươi Curcumin", img: "/ingredients/nghe.avif" },
        { name: "Tiêu đen Phú Quốc", img: "/ingredients/tieuden.avif" },
        { name: "Chanh vàng", img: "/ingredients/chanh.avif" },
      ],
      description:
        "Gừng già và nghệ tươi tạo vị đậm rõ nét; tiêu đen Phú Quốc và chanh vàng bổ sung nốt ấm, chua và thơm.",
      spiceLevel: 4,
      spiceText: "4/5 · Đậm đà ấm nồng",
      easeText: "3.5/5 · Cay sâu hài hòa",
      benefitHighlight: "Hoạt chất Piperine tăng hấp thu Curcumin 2000%, kháng viêm vượt trội & kích hoạt trao đổi chất",
      liquidColor: "#EAB308",
      suggestedAddons: ["nghe", "tieu-den", "chanh-vang"],
      highlightTag: "Lựa chọn phổ biến nhất",
    },
  ] : [
    {
      id: "beginner" as PersonaLevel,
      levelLabel: "Level 1 · Beginner",
      title: "Smooth & Refreshing",
      badgeColor: "#16A34A",
      recipeSlug: "original-citrus",
      recipeName: "Original Citrus (Mild)",
      formula: "Ginger, Turmeric blended with Orange, Pineapple & Celery",
      ingredientsList: [
        { name: "Ginger (Mild)", img: "/ingredients/rung.avif" },
        { name: "Fresh Turmeric", img: "/ingredients/nghe.avif" },
        { name: "Pineapple", img: "/ingredients/thom.avif" },
        { name: "Orange & Celery", img: "/ingredients/chanh.avif" },
      ],
      description:
        "Gentle ginger kick balanced with natural tart-sweet pineapple and citrus. The ideal starting point for your ginger shot ritual.",
      spiceLevel: 2,
      spiceText: "2/5 · Smooth & Gentle",
      easeText: "5/5 · Very easy to drink",
      benefitHighlight: "Packed with natural Vitamin C & digestive enzymes to awaken immunity and comfort digestion",
      liquidColor: "#FBBF24",
      suggestedAddons: ["thom", "mat-ong"],
      highlightTag: "Best for beginners",
    },
    {
      id: "intermediate" as PersonaLevel,
      levelLabel: "Level 2 · 2-3 Weeks in",
      title: "Bold & Energy Surge",
      badgeColor: "#D97706",
      recipeSlug: "golden-shot",
      recipeName: "Golden Shot (Balanced)",
      formula: "Boosted Ginger + Turmeric infused with Black Pepper & Lemon",
      ingredientsList: [
        { name: "Ginger (Boosted)", img: "/ingredients/rung.avif" },
        { name: "Curcumin Turmeric", img: "/ingredients/nghe.avif" },
        { name: "Phu Quoc Pepper", img: "/ingredients/tieuden.avif" },
        { name: "Lemon", img: "/ingredients/chanh.avif" },
      ],
      description:
        "Intense golden ginger and turmeric warmth with a punchy black pepper finish and bright lemon notes.",
      spiceLevel: 4,
      spiceText: "4/5 · Deep warming spice",
      easeText: "3.5/5 · Harmonious kick",
      benefitHighlight: "Piperine boosts Curcumin absorption by 2000%, offering potent anti-inflammatory & metabolic activation",
      liquidColor: "#EAB308",
      suggestedAddons: ["nghe", "tieu-den", "chanh-vang"],
      highlightTag: "Most popular choice",
    },
  ];

  const hasInitialCatalog = Boolean(initialProducts?.length);
  useEffect(() => {
    if (!hasInitialCatalog) {
      void fetchCatalog();
    }
    return () => {
      if (addedNoticeTimerRef.current !== null) {
        window.clearTimeout(addedNoticeTimerRef.current);
      }
    };
  }, [fetchCatalog, hasInitialCatalog]);

  const activePersona = personas.find((p) => p.id === selectedLevel) ?? personas[0];
  const matchedProduct =
    products.find((prod) => prod.slug === activePersona.recipeSlug) ?? products[0];
  const matchedIngredients = activePersona.suggestedAddons
    .map((slug) => ingredients.find((ingredient) => ingredient.slug === slug))
    .filter((ingredient) => ingredient !== undefined);

  function handleAddQuickPack() {
    if (!matchedProduct) return;
    flyCardToCart(recCardRef.current);
    const deliveryDate = getVietnamDateAfterDays(2);

    addItem({
      id: `${activePersona.id}-${crypto.randomUUID()}`,
      productSlug: matchedProduct.slug,
      productName: matchedProduct.name,
      recipeName: activePersona.recipeName,
      ingredientSlugs: matchedIngredients.map((ingredient) => ingredient.slug),
      ingredientNames: matchedIngredients.map((ingredient) => ingredient.name),
      spiceLevel: activePersona.spiceLevel,
      sourLevel: activePersona.id === "beginner" ? 3 : 2,
      sweetLevel: activePersona.id === "beginner" ? 4 : 1,
      intensityLevel: activePersona.spiceLevel,
      liquidColor: activePersona.liquidColor,
      bottleCount: 6,
      quantity: 1,
      deliveryType: "ONCE",
      deliveryDate,
      unitPrice: calculateRecipeUnitPrice(
        {
          productSlug: matchedProduct.slug,
          ingredientSlugs: matchedIngredients.map((ingredient) => ingredient.slug),
          bottleCount: 6,
          deliveryType: "ONCE",
        },
        matchedProduct.basePrice,
      ),
    });

    setAddedNotice(true);
    if (addedNoticeTimerRef.current !== null) {
      window.clearTimeout(addedNoticeTimerRef.current);
    }
    addedNoticeTimerRef.current = window.setTimeout(
      () => setAddedNotice(false),
      3000,
    );
  }

  return (
    <div className="recommendation-card" ref={recCardRef}>
      {/* LEVEL TABS */}
      <div
        className="recommendation-tabs persona-tabs"
        role="tablist"
        aria-label="Level tabs"
      >
        {personas.map((persona) => {
          const isSelected = persona.id === selectedLevel;
          return (
            <button
              key={persona.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              className={`recommendation-tab-btn ${isSelected ? "is-active" : ""}`}
              onClick={() => setSelectedLevel(persona.id)}
            >
              <span className="tab-indicator" style={{ background: persona.badgeColor }} />
              <div className="tab-content">
                <strong>{persona.levelLabel.split(" · ")[1]}</strong>
                <small>{persona.levelLabel.split(" · ")[0]}</small>
              </div>
            </button>
          );
        })}
      </div>

      {/* ACTIVE LEVEL DETAILS */}
      <div className="recommendation-body">
        <div className="recommendation-header">
          <div>
            <span
              className="recommendation-badge"
              style={{ background: `${activePersona.badgeColor}15`, color: activePersona.badgeColor }}
            >
              {activePersona.highlightTag}
            </span>
            <h3>{activePersona.title}</h3>
          </div>
          <span className="recommendation-level-tag">
            {activePersona.levelLabel}
          </span>
        </div>

        {/* INGREDIENT FORMULA PILLS */}
        <div className="formula-box">
          <span className="formula-label">
            {language === "vi" ? "Công thức phối chuẩn:" : "Standard Blend Formula:"}
          </span>
          <p className="formula-text">{activePersona.formula}</p>
          <div className="formula-chips">
            {activePersona.ingredientsList.map((item, idx) => (
              <button
                key={idx}
                type="button"
                className={`formula-chip ${selectedChip === item.name ? "is-selected" : ""}`}
                onClick={() =>
                  setSelectedChip((prev) => (prev === item.name ? null : item.name))
                }
                title={`Select: ${item.name}`}
              >
                {item.img && (
                  <Image
                    src={item.img}
                    alt=""
                    aria-hidden="true"
                    className="chip-thumb"
                    width={36}
                    height={36}
                  />
                )}
                <span>{item.name}</span>
              </button>
            ))}
          </div>
        </div>

        <p className="recommendation-desc">{activePersona.description}</p>

        {/* STATS MATRIX */}
        <div className="recommendation-stats">
          <div className="stat-card">
            <span className="stat-label">{t.common.spiceLevel}</span>
            <strong className="stat-val">{activePersona.spiceText}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">
              {language === "vi" ? "Độ dễ uống" : "Drinkability"}
            </span>
            <strong className="stat-val">{activePersona.easeText}</strong>
          </div>
          <div className="stat-card stat-highlight">
            <span className="stat-label">
              {language === "vi" ? "Lợi ích then chốt" : "Core Benefit"}
            </span>
            <strong className="stat-val">{activePersona.benefitHighlight}</strong>
          </div>
        </div>

        {/* ACTIONS */}
        <div className="recommendation-actions">
          <button
            type="button"
            className="button button-orange recommendation-cta"
            onClick={handleAddQuickPack}
            disabled={!matchedProduct}
          >
            {addedNotice ? (
              <>
                <Check size={18} />{" "}
                {language === "vi" ? "Đã thêm 6 chai vào giỏ" : "Added 6 bottles to cart"}
              </>
            ) : (
              <>
                {matchedProduct
                  ? `${language === "vi" ? "Thêm gói 6 chai" : "Add 6-pack"} (${formatPrice(matchedProduct.basePrice)}/${t.common.bottle})`
                  : t.common.loading}
              </>
            )}
          </button>
          <Link
            className="button button-outline"
            href={`/customize?base=${activePersona.recipeSlug}`}
          >
            {language === "vi" ? "Tùy biến vị theo ý bạn" : "Customize this recipe"}{" "}
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}
