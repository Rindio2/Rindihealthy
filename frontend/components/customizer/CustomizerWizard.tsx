"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Droplets,
  Flame,
  Leaf,
  Package,
  PencilLine,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import { DeferredBottleCanvas } from "@/components/3d/DeferredBottleCanvas";
import { calculateRecipeUnitPrice } from "@/lib/pricing";
import { flyCardToCart } from "@/lib/utils/fly-to-cart";
import { useCartStore } from "@/stores/cart-store";
import {
  MAX_CUSTOM_INGREDIENTS,
  useCustomizerStore,
} from "@/stores/customizer-store";
import { useCatalogStore } from "@/stores/catalog-store";
import { ensureFutureDeliveryDate, getVietnamDateAfterDays } from "@/lib/utils/date";
import { useTranslation } from "@/lib/i18n";

export function CustomizerWizard() {
  const { t, formatPrice, language } = useTranslation();
  const searchParams = useSearchParams();
  const store = useCustomizerStore();
  const addItem = useCartStore((state) => state.addItem);
  const previewRef = useRef<HTMLElement>(null);
  const { products, ingredients, fetchCatalog, isLoading } = useCatalogStore();
  const minDate = useMemo(() => getVietnamDateAfterDays(2), []);

  const steps = [
    { id: 1, label: language === "vi" ? "Nền" : "Base", icon: Droplets },
    { id: 2, label: language === "vi" ? "Khẩu vị" : "Taste", icon: Flame },
    { id: 3, label: language === "vi" ? "Thêm vị" : "Add-ons", icon: Leaf },
    { id: 4, label: language === "vi" ? "Gói" : "Pack", icon: Package },
    { id: 5, label: language === "vi" ? "Nhãn" : "Label", icon: PencilLine },
  ];

  const packOptions = language === "vi" ? [
    { count: 6, label: "Gói thử", note: "6 chai" },
    { count: 7, label: "7 ngày", note: "1 chai / ngày" },
    { count: 14, label: "14 ngày", note: "Giữ nhịp hai tuần" },
    { count: 30, label: "30 ngày", note: "Một tháng đều đặn" },
  ] : [
    { count: 6, label: "Starter Pack", note: "6 bottles" },
    { count: 7, label: "7 Days", note: "1 bottle / day" },
    { count: 14, label: "14 Days", note: "2-week consistency" },
    { count: 30, label: "30 Days", note: "Full month supply" },
  ];

  function levelText(value: number) {
    if (language === "en") {
      if (value <= 2) return "Mild";
      if (value <= 4) return "Medium";
      return "Strong";
    }
    if (value <= 2) return "Nhẹ";
    if (value <= 4) return "Vừa";
    return "Mạnh";
  }

  useEffect(() => {
    void fetchCatalog();
  }, [fetchCatalog]);

  useEffect(() => {
    const base = searchParams.get("base");
    if (base && products.some((product) => product.slug === base)) {
      store.patch({ productSlug: base });
    }
    const safeDeliveryDate = ensureFutureDeliveryDate(store.deliveryDate);
    if (safeDeliveryDate !== store.deliveryDate) {
      store.patch({ deliveryDate: safeDeliveryDate });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products]);

  const {
    ingredientSlugs,
    productSlug,
    deliveryType,
    patch: patchCustomizer,
  } = store;

  useEffect(() => {
    const activeIngredientSlugs = new Set(
      ingredients.map((ingredient) => ingredient.slug),
    );
    const sanitizedIngredients = [...new Set(ingredientSlugs)]
      .filter((slug) => activeIngredientSlugs.has(slug))
      .slice(0, MAX_CUSTOM_INGREDIENTS);
    const ingredientsChanged =
      sanitizedIngredients.length !== ingredientSlugs.length ||
      sanitizedIngredients.some(
        (slug, index) => slug !== ingredientSlugs[index],
      );
    const productIsActive = products.some(
      (product) => product.slug === productSlug,
    );
    if (
      ingredientsChanged ||
      deliveryType !== "ONCE" ||
      !productIsActive
    ) {
      patchCustomizer({
        ...(ingredientsChanged
          ? { ingredientSlugs: sanitizedIngredients }
          : {}),
        ...(deliveryType !== "ONCE" ? { deliveryType: "ONCE" } : {}),
        ...(!productIsActive && products[0]
          ? {
              productSlug: products[0].slug,
              spiceLevel: products[0].spiceLevel,
            }
          : {}),
      });
    }
  }, [products, ingredients, ingredientSlugs, productSlug, deliveryType, patchCustomizer]);

  const product =
    products.find((item) => item.slug === store.productSlug) ?? products[0];

  const selectedIngredients = useMemo(
    () =>
      store.ingredientSlugs
        .map((slug) => ingredients.find((item) => item.slug === slug))
        .filter(
          (item): item is NonNullable<typeof item> => typeof item !== "undefined",
        ),
    [store.ingredientSlugs, ingredients],
  );

  const unitPrice = useMemo(() => {
    if (!product) return 0;
    return calculateRecipeUnitPrice(
      {
        productSlug: product.slug,
        ingredientSlugs: store.ingredientSlugs,
        bottleCount: store.bottleCount,
        deliveryType: store.deliveryType,
      },
      product.basePrice,
    );
  }, [product, store.ingredientSlugs, store.bottleCount, store.deliveryType]);

  const autoName = useMemo(() => {
    if (!product) return "GINGER SPARK";
    if (store.ingredientSlugs.length === 0) return `${product.name} Custom`;
    const firstTwo = selectedIngredients
      .slice(0, 2)
      .map((item) => item.name.replace(/\s+/g, ""))
      .join(" ");
    return `${product.name} ${firstTwo}`.slice(0, 28);
  }, [product, selectedIngredients, store.ingredientSlugs]);

  const labelName = store.recipeName.trim() || autoName;

  if (isLoading || !product) {
    return (
      <main className="customizer-page">
        <div className="customizer-loading" role="status">
          {t.common.loading}
        </div>
      </main>
    );
  }

  const applyIngredientPreset = (slugs: string[], spiceLevel: number) => {
    const activeSlugs = new Set(ingredients.map((item) => item.slug));
    store.patch({
      ingredientSlugs: slugs
        .filter((slug) => activeSlugs.has(slug))
        .slice(0, MAX_CUSTOM_INGREDIENTS),
      spiceLevel,
    });
  };

  function addToCart() {
    flyCardToCart(previewRef.current);
    addItem({
      id: `custom-${crypto.randomUUID()}`,
      productSlug: product.slug,
      productName: product.name,
      recipeName: labelName,
      ingredientSlugs: store.ingredientSlugs,
      ingredientNames: selectedIngredients.map((ingredient) => ingredient.name),
      spiceLevel: store.spiceLevel,
      sourLevel: store.sourLevel,
      sweetLevel: store.sweetLevel,
      intensityLevel: store.intensityLevel,
      liquidColor: product.liquidColor,
      bottleCount: store.bottleCount,
      quantity: 1,
      deliveryType: store.deliveryType,
      deliveryDate: store.deliveryDate || minDate,
      unitPrice,
    });
  }

  return (
    <main className="customizer-page">
      <section className="customizer-intro">
        <span className="eyebrow">
          {language === "vi" ? "Phòng pha GINGER SPARK" : "GINGER SPARK Lab"}
        </span>
        <h1>
          {language === "vi" ? "Shot này, bạn làm chủ." : "Your Shot. Your Rules."}
        </h1>
        <p>
          {language === "vi"
            ? "Tinh chỉnh từng nấc vị và nhìn chai của bạn thay đổi theo thời gian thực."
            : "Fine-tune every flavor note and watch your 3D bottle adapt in real time."}
        </p>
      </section>

      <div className="customizer-shell">
        <aside className="customizer-preview" ref={previewRef}>
          <div className="customizer-bottle">
            <DeferredBottleCanvas
              liquidColor={product.liquidColor}
              label={labelName}
              progress={0.82}
              interactive={true}
            />
          </div>
          <div className="preview-meta">
            <span>
              <i style={{ background: product.liquidColor }} /> {product.name}
            </span>
            <strong>{labelName}</strong>
            <p>
              {t.common.spiceLevel} {levelText(store.spiceLevel).toLowerCase()} ·{" "}
              {language === "vi" ? "Chua" : "Sour"} {levelText(store.sourLevel).toLowerCase()} ·{" "}
              {selectedIngredients.length
                ? `+ ${selectedIngredients.map((item) => item.name).join(", ")}`
                : language === "vi" ? "Không thêm vị" : "No add-ons"}
            </p>
          </div>
        </aside>

        <section className="wizard-panel" aria-label={t.customizer.title}>
          <nav className="wizard-steps" aria-label="Steps">
            {steps.map((item) => (
              <button
                key={item.id}
                type="button"
                className={store.step === item.id ? "active" : ""}
                onClick={() => store.setStep(item.id)}
                aria-current={store.step === item.id ? "step" : undefined}
              >
                <span>
                  {store.step > item.id ? <Check size={15} /> : <item.icon size={15} />}
                </span>
                {item.label}
              </button>
            ))}
          </nav>

          <div className="wizard-content">
            {store.step === 1 && (
              <div className="wizard-step">
                <StepHeading
                  number="01"
                  title={t.customizer.step1Title}
                  copy={t.customizer.step1Desc}
                />
                <div className="base-options">
                  {products.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      className={store.productSlug === item.slug ? "selected" : ""}
                      onClick={() =>
                        store.patch({
                          productSlug: item.slug,
                          spiceLevel: item.spiceLevel,
                        })
                      }
                    >
                      <span
                        className="base-color"
                        style={{ background: item.liquidColor }}
                      />
                      <span>
                        <strong>{item.name}</strong>
                        <small>{item.description}</small>
                        <b>{formatPrice(item.basePrice)} / {t.common.bottle}</b>
                      </span>
                      <i>{store.productSlug === item.slug && <Check size={15} />}</i>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {store.step === 2 && (
              <div className="wizard-step">
                <StepHeading
                  number="02"
                  title={t.customizer.step2Title}
                  copy={t.customizer.step2Desc}
                />
                <div className="taste-sliders">
                  {[
                    ["spiceLevel", t.common.spiceLevel, store.spiceLevel],
                    ["sourLevel", language === "vi" ? "Độ chua" : "Sourness", store.sourLevel],
                    ["sweetLevel", t.common.sweetness, store.sweetLevel],
                    ["intensityLevel", language === "vi" ? "Độ đậm" : "Intensity", store.intensityLevel],
                  ].map(([key, label, value]) => (
                    <label key={String(key)}>
                      <span>
                        <b>{label}</b>
                        <em>{levelText(Number(value))}</em>
                      </span>
                      <input
                        type="range"
                        min="1"
                        max="5"
                        step="1"
                        value={Number(value)}
                        onChange={(event) =>
                          store.patch({ [key]: Number(event.target.value) })
                        }
                      />
                      <small>
                        <span>{language === "vi" ? "Nhẹ" : "Mild"}</span>
                        <span>{language === "vi" ? "Vừa" : "Medium"}</span>
                        <span>{language === "vi" ? "Mạnh" : "Strong"}</span>
                      </small>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {store.step === 3 && (
              <div className="wizard-step">
                <StepHeading
                  number="03"
                  title={t.customizer.step3Title}
                  copy={t.customizer.step3Desc}
                />

                {/* GỢI Ý PHỐI VỊ THEO CẤP ĐỘ */}
                <div className="flavor-presets-box">
                  <div className="presets-box-header">
                    <Sparkles size={16} />
                    <span>
                      {language === "vi"
                        ? "Gợi ý phối vị theo cấp độ trải nghiệm:"
                        : "Recommended presets for your level:"}
                    </span>
                  </div>
                  <div className="flavor-presets-grid">
                    <button
                      type="button"
                      className="preset-btn"
                      onClick={() =>
                        applyIngredientPreset(
                          ["thom", "mat-ong", "chanh-vang"],
                          2,
                        )
                      }
                    >
                      <span className="preset-pill green">
                        {language === "vi" ? "Mới bắt đầu" : "Beginner"}
                      </span>
                      <strong>
                        {language === "vi" ? "Thơm + Mật ong + Chanh" : "Pineapple + Honey + Lemon"}
                      </strong>
                      <small>
                        {language === "vi"
                          ? "Ngọt thanh, dịu vị cay, cực kỳ dễ uống"
                          : "Naturally sweet, mild spice, refreshing start"}
                      </small>
                    </button>
                    <button
                      type="button"
                      className="preset-btn"
                      onClick={() =>
                        applyIngredientPreset(
                          ["nghe", "tieu-den", "chanh-vang"],
                          4,
                        )
                      }
                    >
                      <span className="preset-pill orange">
                        {language === "vi" ? "Từ 2-3 tuần" : "Regular"}
                      </span>
                      <strong>
                        {language === "vi" ? "Nghệ + Tiêu đen + Chanh" : "Turmeric + Black Pepper + Lemon"}
                      </strong>
                      <small>
                        {language === "vi"
                          ? "Đậm gừng nghệ, thêm nốt tiêu ấm rõ nét"
                          : "Rich turmeric aroma with warming pepper note"}
                      </small>
                    </button>
                    <button
                      type="button"
                      className="preset-btn"
                      onClick={() =>
                        applyIngredientPreset(["nghe", "tieu-den"], 5)
                      }
                    >
                      <span className="preset-pill red">
                        {language === "vi" ? "Nồng độ cao" : "Ultra Kick"}
                      </span>
                      <strong>
                        {language === "vi" ? "Nghệ tươi + Tiêu đen" : "Fresh Turmeric + Black Pepper"}
                      </strong>
                      <small>
                        {language === "vi"
                          ? "Vị cay đậm, dành cho người đã quen ginger shot"
                          : "Fiery ginger heat for experienced shot drinkers"}
                      </small>
                    </button>
                  </div>
                </div>

                <p role="status" aria-live="polite">
                  {language === "vi"
                    ? `Đã chọn ${store.ingredientSlugs.length}/${MAX_CUSTOM_INGREDIENTS}${
                        store.ingredientSlugs.length >= MAX_CUSTOM_INGREDIENTS
                          ? " · Bỏ một nguyên liệu để chọn vị khác."
                          : ""
                      }`
                    : `Selected ${store.ingredientSlugs.length}/${MAX_CUSTOM_INGREDIENTS}${
                        store.ingredientSlugs.length >= MAX_CUSTOM_INGREDIENTS
                          ? " · Deselect one to add another."
                          : ""
                      }`}
                </p>

                <div className="addon-grid">
                  {ingredients.map((ingredient) => {
                    const selected = store.ingredientSlugs.includes(ingredient.slug);
                    return (
                      <button
                        type="button"
                        key={ingredient.id}
                        className={selected ? "selected" : ""}
                        disabled={
                          !selected &&
                          store.ingredientSlugs.length >= MAX_CUSTOM_INGREDIENTS
                        }
                        onClick={() => store.toggleIngredient(ingredient.slug)}
                      >
                        <span
                          className="addon-orb"
                          style={{ background: ingredient.accent }}
                        >
                          {ingredient.imageUrl ? (
                            <Image
                               src={ingredient.imageUrl}
                               alt=""
                               aria-hidden="true"
                               className="addon-orb-img"
                               width={72}
                               height={72}
                             />
                          ) : (
                            <Leaf size={19} />
                          )}
                        </span>
                        <span>
                          <strong>{ingredient.name}</strong>
                          <small>{ingredient.description}</small>
                          {ingredient.benefits && ingredient.benefits[0] && (
                            <em className="addon-benefit-tag">
                              💡 {ingredient.benefits[0]}
                            </em>
                          )}
                          <b>
                            {ingredient.additionalPrice > 0
                              ? `+${formatPrice(ingredient.additionalPrice)} / ${t.common.bottle}`
                              : t.common.free}
                          </b>
                        </span>
                        <i>{selected ? <Check size={15} /> : "+"}</i>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {store.step === 4 && (
              <div className="wizard-step">
                <StepHeading
                  number="04"
                  title={t.customizer.step4Title}
                  copy={t.customizer.step4Desc}
                />
                <div className="pack-options">
                  {packOptions.map((pack) => (
                    <button
                      type="button"
                      key={pack.count}
                      className={store.bottleCount === pack.count ? "selected" : ""}
                      onClick={() => store.patch({ bottleCount: pack.count })}
                    >
                      <span>{pack.count}</span>
                      <strong>{pack.label}</strong>
                      <small>{pack.note}</small>
                      {store.bottleCount === pack.count && <Check size={17} />}
                    </button>
                  ))}
                </div>
                <div className="delivery-types">
                  <button
                    type="button"
                    className={store.deliveryType === "ONCE" ? "selected" : ""}
                    onClick={() => store.patch({ deliveryType: "ONCE" })}
                  >
                    <Package />
                    <span>
                      <strong>{language === "vi" ? "Giao một lần" : "One-off Delivery"}</strong>
                      <small>{language === "vi" ? "Không tự động lặp lại" : "No auto-renewal"}</small>
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    title={language === "vi" ? "Sắp ra mắt" : "Coming soon"}
                  >
                    <RefreshCw />
                    <span>
                      <strong>{language === "vi" ? "Giao định kỳ · Sắp ra mắt" : "Subscription · Coming Soon"}</strong>
                      <small>{language === "vi" ? "Chưa thể chọn ở phiên bản này" : "Not yet available"}</small>
                    </span>
                  </button>
                </div>
                <label className="date-field">
                  <span>
                    <CalendarDays size={18} /> {language === "vi" ? "Ngày giao đầu tiên" : "Delivery Date"}
                  </span>
                  <input
                    type="date"
                    min={minDate}
                    value={store.deliveryDate || minDate}
                    onChange={(event) =>
                      store.patch({ deliveryDate: event.target.value })
                    }
                  />
                </label>
              </div>
            )}

            {store.step === 5 && (
              <div className="wizard-step">
                <StepHeading
                  number="05"
                  title={t.customizer.customLabel}
                  copy={language === "vi" ? "Tối đa 28 ký tự. Để trống, chúng tôi sẽ gợi ý một cái tên." : "Max 28 characters. Leave empty for an automatic name."}
                />
                <label className="recipe-name-field">
                  <span>{t.customizer.customNameLabel}</span>
                  <div>
                    <input
                      value={store.recipeName}
                      maxLength={28}
                      placeholder={autoName}
                      onChange={(event) =>
                        store.patch({ recipeName: event.target.value })
                      }
                    />
                    <small>{store.recipeName.length}/28</small>
                  </div>
                </label>
                <div className="recipe-summary">
                  <div>
                    <span className="summary-spark"><Sparkles /></span>
                    <div>
                      <span>{t.customizer.formulaSummary}</span>
                      <h3>{labelName}</h3>
                    </div>
                  </div>
                  <dl>
                    <div><dt>{t.customizer.selectBase}</dt><dd>{product.name}</dd></div>
                    <div><dt>{language === "vi" ? "Khẩu vị" : "Taste"}</dt><dd>{t.common.spiceLevel} {store.spiceLevel}/5 · {language === "vi" ? "Chua" : "Sour"} {store.sourLevel}/5</dd></div>
                    <div><dt>{t.customizer.selectAddons}</dt><dd>{selectedIngredients.length ? selectedIngredients.map((item) => item.name).join(", ") : t.common.none ?? "None"}</dd></div>
                    <div><dt>{t.common.pack}</dt><dd>{store.bottleCount} {t.common.bottle} · {language === "vi" ? "Giao một lần" : "One-off"}</dd></div>
                  </dl>
                  <div className="summary-total">
                    <span>{t.common.total}</span>
                    <strong>{formatPrice(unitPrice)}</strong>
                  </div>
                  <button className="button button-orange" type="button" onClick={addToCart}>
                    {t.customizer.saveAndOrder} <ArrowRight size={18} />
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="wizard-nav">
            <button
              className="button button-ghost"
              type="button"
              disabled={store.step === 1}
              onClick={() => store.setStep(store.step - 1)}
            >
              <ArrowLeft size={17} /> {t.common.back}
            </button>
            {store.step < 5 && (
              <button
                className="button button-dark"
                type="button"
                onClick={() => store.setStep(store.step + 1)}
              >
                {t.common.continue} <ArrowRight size={17} />
              </button>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

function StepHeading({
  number,
  title,
  copy,
}: {
  number: string;
  title: string;
  copy: string;
}) {
  return (
    <div className="step-heading">
      <span>{number}</span>
      <div>
        <h2>{title}</h2>
        <p>{copy}</p>
      </div>
    </div>
  );
}
