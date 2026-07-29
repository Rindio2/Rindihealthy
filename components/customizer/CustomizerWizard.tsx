"use client";

import dynamic from "next/dynamic";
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
import { useEffect, useMemo } from "react";
import { BottleFallback } from "@/components/3d/BottleCanvas";
import { ingredients, products } from "@/data/catalog";
import { calculateRecipeUnitPrice } from "@/lib/pricing";
import { formatVnd } from "@/lib/utils/format";
import { useCartStore } from "@/stores/cart-store";
import { useCustomizerStore } from "@/stores/customizer-store";

const BottleCanvas = dynamic(() => import("@/components/3d/BottleCanvas"), {
  ssr: false,
  loading: () => <BottleFallback />,
});

const steps = [
  { id: 1, label: "Nền", icon: Droplets },
  { id: 2, label: "Khẩu vị", icon: Flame },
  { id: 3, label: "Thêm vị", icon: Leaf },
  { id: 4, label: "Gói", icon: Package },
  { id: 5, label: "Nhãn", icon: PencilLine },
];

const packOptions = [
  { count: 6, label: "Gói thử", note: "6 chai" },
  { count: 7, label: "7 ngày", note: "1 chai / ngày" },
  { count: 14, label: "14 ngày", note: "Giữ nhịp hai tuần" },
  { count: 30, label: "30 ngày", note: "Một tháng đều đặn" },
];

const DEFAULT_DELIVERY_DATE = new Date(Date.now() + 2 * 86_400_000)
  .toISOString()
  .slice(0, 10);

function levelText(value: number) {
  if (value <= 2) return "Nhẹ";
  if (value <= 4) return "Vừa";
  return "Mạnh";
}

export function CustomizerWizard() {
  const searchParams = useSearchParams();
  const store = useCustomizerStore();
  const addItem = useCartStore((state) => state.addItem);
  const minDate = useMemo(() => DEFAULT_DELIVERY_DATE, []);

  useEffect(() => {
    const base = searchParams.get("base");
    if (base && products.some((product) => product.slug === base)) {
      store.patch({ productSlug: base });
    }
    if (!store.deliveryDate) store.patch({ deliveryDate: minDate });
    // Intentionally only sync query/default date on first mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const product =
    products.find((item) => item.slug === store.productSlug) ?? products[0];
  const selectedIngredients = ingredients.filter((ingredient) =>
    store.ingredientSlugs.includes(ingredient.slug),
  );
  const autoName = `${product.name} · ${levelText(store.spiceLevel)}`;
  const labelName = store.recipeName.trim() || autoName;
  const unitPrice = calculateRecipeUnitPrice({
    productSlug: product.slug,
    ingredientSlugs: store.ingredientSlugs,
    bottleCount: store.bottleCount,
    deliveryType: store.deliveryType,
  });

  function addToCart() {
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
        <span className="eyebrow">Phòng pha GINGER SPARK</span>
        <h1>Shot này, bạn làm chủ.</h1>
        <p>
          Tinh chỉnh từng nấc vị và nhìn chai của bạn thay đổi theo thời gian thực.
        </p>
      </section>

      <div className="customizer-shell">
        <aside className="customizer-preview">
          <div className="customizer-bottle">
            <BottleCanvas
              liquidColor={product.liquidColor}
              label={labelName}
              progress={0.82}
            />
          </div>
          <div className="preview-meta">
            <span>
              <i style={{ background: product.liquidColor }} /> {product.name}
            </span>
            <strong>{labelName}</strong>
            <p>
              Cay {levelText(store.spiceLevel).toLowerCase()} · Chua{" "}
              {levelText(store.sourLevel).toLowerCase()} ·{" "}
              {selectedIngredients.length
                ? `+ ${selectedIngredients.map((item) => item.name).join(", ")}`
                : "Không thêm vị"}
            </p>
          </div>
        </aside>

        <section className="wizard-panel" aria-label="Trình tạo công thức">
          <nav className="wizard-steps" aria-label="Các bước">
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
                  title="Chọn nền cho cú bật"
                  copy="Mỗi nền có một màu sắc và điểm cay khởi đầu khác nhau."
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
                        <b>{formatVnd(item.basePrice)} / chai</b>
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
                  title="Chỉnh khẩu vị"
                  copy="Kéo từng thanh. Chúng tôi sẽ cân công thức quanh nền đã chọn."
                />
                <div className="taste-sliders">
                  {[
                    ["spiceLevel", "Độ cay", store.spiceLevel],
                    ["sourLevel", "Độ chua", store.sourLevel],
                    ["sweetLevel", "Độ ngọt", store.sweetLevel],
                    ["intensityLevel", "Độ đậm", store.intensityLevel],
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
                        <span>Nhẹ</span>
                        <span>Vừa</span>
                        <span>Mạnh</span>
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
                  title="Thêm một nốt riêng"
                  copy="Chọn tối đa năm nguyên liệu. Giá cộng thêm được tính theo mỗi chai."
                />
                <div className="addon-grid">
                  {ingredients.map((ingredient) => {
                    const selected = store.ingredientSlugs.includes(ingredient.slug);
                    return (
                      <button
                        type="button"
                        key={ingredient.id}
                        className={selected ? "selected" : ""}
                        onClick={() => store.toggleIngredient(ingredient.slug)}
                      >
                        <span
                          className="addon-orb"
                          style={{ background: ingredient.accent }}
                        >
                          <Leaf size={19} />
                        </span>
                        <span>
                          <strong>{ingredient.name}</strong>
                          <small>{ingredient.description}</small>
                          <b>+{formatVnd(ingredient.additionalPrice)} / chai</b>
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
                  title="Chọn nhịp giao"
                  copy="Thử trước hoặc giữ một lịch đều. Gói định kỳ được giảm 8%."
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
                    <span><strong>Giao một lần</strong><small>Không tự động lặp lại</small></span>
                  </button>
                  <button
                    type="button"
                    className={
                      store.deliveryType === "SUBSCRIPTION" ? "selected" : ""
                    }
                    onClick={() => store.patch({ deliveryType: "SUBSCRIPTION" })}
                  >
                    <RefreshCw />
                    <span><strong>Giao định kỳ</strong><small>Tiết kiệm 8% mỗi kỳ</small></span>
                  </button>
                </div>
                <label className="date-field">
                  <span><CalendarDays size={18} /> Ngày giao đầu tiên</span>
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
                  title="Đặt tên lên nhãn"
                  copy="Tối đa 28 ký tự. Để trống, chúng tôi sẽ gợi ý một cái tên."
                />
                <label className="recipe-name-field">
                  <span>Tên công thức</span>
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
                      <span>Công thức hoàn chỉnh</span>
                      <h3>{labelName}</h3>
                    </div>
                  </div>
                  <dl>
                    <div><dt>Nền</dt><dd>{product.name}</dd></div>
                    <div><dt>Khẩu vị</dt><dd>Cay {store.spiceLevel}/5 · Chua {store.sourLevel}/5</dd></div>
                    <div><dt>Thêm vị</dt><dd>{selectedIngredients.length ? selectedIngredients.map((item) => item.name).join(", ") : "Không thêm"}</dd></div>
                    <div><dt>Gói</dt><dd>{store.bottleCount} chai · {store.deliveryType === "SUBSCRIPTION" ? "Định kỳ" : "Một lần"}</dd></div>
                  </dl>
                  <div className="summary-total">
                    <span>Tổng gói</span>
                    <strong>{formatVnd(unitPrice)}</strong>
                  </div>
                  <button className="button button-orange" type="button" onClick={addToCart}>
                    Thêm công thức vào giỏ <ArrowRight size={18} />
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
              <ArrowLeft size={17} /> Quay lại
            </button>
            {store.step < 5 && (
              <button
                className="button button-dark"
                type="button"
                onClick={() => store.setStep(store.step + 1)}
              >
                Tiếp tục <ArrowRight size={17} />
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
