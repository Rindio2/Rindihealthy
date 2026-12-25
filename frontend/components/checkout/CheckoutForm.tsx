"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  LockKeyhole,
  MapPin,
  PackageCheck,
  Truck,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { calculateCartTotals } from "@/lib/pricing";
import { ensureFutureDeliveryDate, getVietnamDateAfterDays } from "@/lib/utils/date";
import { cacheRecentOrder } from "@/lib/orders/session";
import { buildCreateOrderRequest } from "@/lib/orders/request";
import {
  checkoutSchema,
  type CheckoutInput,
} from "@/lib/validation/checkout";
import { useCartStore } from "@/stores/cart-store";
import { useAuthStore } from "@/stores/auth-store";
import { useTranslation } from "@/lib/i18n";
import type { OrderRecord } from "@/types/order";

const checkoutIdempotencyStorageKey = "ginger-spark-checkout-idempotency";
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
let volatileCheckoutIdempotencyKey: string | undefined;

function getCheckoutIdempotencyKey() {
  try {
    const stored = window.sessionStorage.getItem(checkoutIdempotencyStorageKey);
    if (stored && uuidPattern.test(stored)) return stored;
    const created = crypto.randomUUID();
    window.sessionStorage.setItem(checkoutIdempotencyStorageKey, created);
    return created;
  } catch {
    volatileCheckoutIdempotencyKey ??= crypto.randomUUID();
    return volatileCheckoutIdempotencyKey;
  }
}

function clearCheckoutIdempotencyKey(key: string) {
  if (volatileCheckoutIdempotencyKey === key) {
    volatileCheckoutIdempotencyKey = undefined;
  }
  try {
    if (window.sessionStorage.getItem(checkoutIdempotencyStorageKey) === key) {
      window.sessionStorage.removeItem(checkoutIdempotencyStorageKey);
    }
  } catch {
    // Storage can be unavailable in privacy-restricted browser contexts.
  }
}

export function CheckoutForm() {
  const router = useRouter();
  const { t, formatPrice, language } = useTranslation();
  const items = useCartStore((state) => state.items);
  const discountCode = useCartStore((state) => state.discountCode);
  const clearCart = useCartStore((state) => state.clearCart);
  const user = useAuthStore((state) => state.user);
  const [serverError, setServerError] = useState("");
  const totals = useMemo(
    () => calculateCartTotals(items, discountCode),
    [items, discountCode],
  );
  const minDate = useMemo(() => getVietnamDateAfterDays(2), []);
  const defaultDeliveryDate = ensureFutureDeliveryDate(items[0]?.deliveryDate);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutInput>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      customerName: user?.name || "",
      phone: user?.phone || "",
      email: user?.email || "",
      line1: user?.address?.line1 || "",
      ward: user?.address?.ward || "",
      district: user?.address?.district || "",
      province: user?.address?.province || "TP. Hồ Chí Minh",
      note: user?.address?.note || "",
      deliveryDate: defaultDeliveryDate,
      paymentMethod: "COD",
      discountCode,
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        customerName: user.name,
        phone: user.phone || "",
        email: user.email || "",
        line1: user.address?.line1 || "",
        ward: user.address?.ward || "",
        district: user.address?.district || "",
        province: user.address?.province || "TP. Hồ Chí Minh",
        note: user.address?.note || "",
        deliveryDate: defaultDeliveryDate,
        paymentMethod: "COD",
        discountCode,
      });
    }
  }, [user, reset, defaultDeliveryDate, discountCode]);

  if (items.length === 0) {
    return (
      <main className="checkout-empty">
        <PackageCheck size={48} />
        <h1>{t.cart.emptyTitle}</h1>
        <p>{t.cart.emptySubtitle}</p>
        <Link className="button button-orange" href="/customize">
          {t.home.customizerTeaser.cta}
        </Link>
      </main>
    );
  }

  async function onSubmit(data: CheckoutInput) {
    setServerError("");
    const idempotencyKey = getCheckoutIdempotencyKey();
    const payload = buildCreateOrderRequest(data, items);

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify(payload),
      });

      const result = (await response.json()) as {
        ok: boolean;
        data?: OrderRecord;
        error?: { message: string };
      };

      if (!response.ok || !result.data) {
        setServerError(result.error?.message ?? t.checkout.validationErrors);
        return;
      }

      clearCheckoutIdempotencyKey(idempotencyKey);
      cacheRecentOrder(result.data);
      clearCart();
      router.push(`/order-success/${result.data.orderCode}`);
    } catch {
      setServerError(t.common.error);
    }
  }

  return (
    <main className="checkout-page">
      <Link className="text-link checkout-back" href="/products">
        <ArrowLeft size={17} /> {t.common.continue}
      </Link>

      <div className="checkout-grid">
        <form className="checkout-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="checkout-header">
            <span className="eyebrow">{t.checkout.title}</span>
            <h1>{t.checkout.subtitle}</h1>
          </div>

          {serverError && (
            <div className="form-server-error" role="alert">
              {serverError}
            </div>
          )}

          <fieldset>
            <legend>
              <span>01</span>
              {t.checkout.contactInfoTitle}
            </legend>
            <div className="form-grid">
              <Field
                id="customerName"
                label={t.checkout.fullName}
                error={errors.customerName?.message}
                wide
              >
                <input
                  id="customerName"
                  autoComplete="name"
                  placeholder={t.checkout.fullNamePlaceholder}
                  {...register("customerName")}
                  aria-invalid={Boolean(errors.customerName)}
                />
              </Field>
              <Field id="phone" label={t.checkout.phone} error={errors.phone?.message}>
                <input
                  id="phone"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder={t.checkout.phonePlaceholder}
                  {...register("phone")}
                  aria-invalid={Boolean(errors.phone)}
                />
              </Field>
              <Field
                id="email"
                label={t.checkout.email}
                error={errors.email?.message}
                wide
              >
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder={t.checkout.emailPlaceholder}
                  {...register("email")}
                  aria-invalid={Boolean(errors.email)}
                />
              </Field>
            </div>
          </fieldset>

          <fieldset>
            <legend>
              <span>02</span>
              {t.checkout.shippingAddressTitle}
            </legend>
            <div className="form-grid">
              <Field id="line1" label={t.checkout.address} error={errors.line1?.message} wide>
                <div className="input-with-icon">
                  <MapPin size={17} />
                  <input
                    id="line1"
                    autoComplete="street-address"
                    placeholder={t.checkout.addressPlaceholder}
                    {...register("line1")}
                    aria-invalid={Boolean(errors.line1)}
                  />
                </div>
              </Field>
              <Field id="ward" label={t.checkout.ward} error={errors.ward?.message}>
                <input id="ward" {...register("ward")} aria-invalid={Boolean(errors.ward)} />
              </Field>
              <Field id="district" label={t.checkout.district} error={errors.district?.message}>
                <input id="district" {...register("district")} aria-invalid={Boolean(errors.district)} />
              </Field>
              <Field id="province" label={t.checkout.city} error={errors.province?.message}>
                <input id="province" {...register("province")} aria-invalid={Boolean(errors.province)} />
              </Field>
              <Field id="deliveryDate" label={t.checkout.deliveryDate} error={errors.deliveryDate?.message}>
                <input
                  id="deliveryDate"
                  type="date"
                  min={minDate}
                  {...register("deliveryDate")}
                  aria-invalid={Boolean(errors.deliveryDate)}
                />
              </Field>
              <Field id="note" label={t.checkout.deliveryNotes} error={errors.note?.message} wide>
                <textarea
                  id="note"
                  rows={3}
                  placeholder={t.checkout.deliveryNotesPlaceholder}
                  {...register("note")}
                />
              </Field>
            </div>
          </fieldset>

          <fieldset>
            <legend>
              <span>03</span>
              {t.checkout.paymentMethodTitle}
            </legend>
            <div className="payment-options">
              <label>
                <input type="radio" value="COD" {...register("paymentMethod")} />
                <span>
                  <Truck />
                  <b>{t.checkout.codMethod}</b>
                  <small>{t.checkout.codDesc}</small>
                </span>
              </label>
              <label>
                <input type="radio" value="BANK_TRANSFER" {...register("paymentMethod")} />
                <span>
                  <CreditCard />
                  <b>{t.checkout.bankingMethod}</b>
                  <small>{t.checkout.bankingDesc}</small>
                </span>
              </label>
            </div>
          </fieldset>

          <button
            className="button button-orange submit-order"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? t.checkout.placingOrder : t.checkout.placeOrderBtn}
            {!isSubmitting && <ArrowRight size={18} />}
          </button>
          <p className="secure-note">
            <LockKeyhole size={15} />{" "}
            {language === "vi"
              ? "Bảo mật thông tin khách hàng tuyệt đối."
              : "End-to-end encrypted secure checkout."}
          </p>
        </form>

        <aside className="checkout-summary">
          <span className="eyebrow">{t.checkout.orderSummaryTitle}</span>
          <h2>
            {items.length} {t.cart.itemsCount}
          </h2>
          <div className="summary-items">
            {items.map((item) => (
              <article key={item.id}>
                <div
                  className="summary-dot"
                  style={{ background: item.liquidColor }}
                />
                <div>
                  <strong>{item.recipeName}</strong>
                  <span>
                    {item.bottleCount} {t.common.bottle} × {item.quantity}
                  </span>
                  <small>
                    {item.ingredientNames.length
                      ? `+ ${item.ingredientNames.join(", ")}`
                      : item.productName}
                  </small>
                </div>
                <b>{formatPrice(item.unitPrice * item.quantity)}</b>
              </article>
            ))}
          </div>
          <dl className="checkout-totals">
            <div>
              <dt>{t.cart.subtotal}</dt>
              <dd>{formatPrice(totals.subtotal)}</dd>
            </div>
            <div>
              <dt>{t.common.shipping}</dt>
              <dd>
                {totals.shippingFee ? formatPrice(totals.shippingFee) : t.common.free}
              </dd>
            </div>
            {totals.discount > 0 && (
              <div>
                <dt>{t.checkout.discountTitle}</dt>
                <dd>−{formatPrice(totals.discount)}</dd>
              </div>
            )}
            <div>
              <dt>{t.common.total}</dt>
              <dd>{formatPrice(totals.total)}</dd>
            </div>
          </dl>
          <div className="summary-assurance">
            <CheckCircle2 />
            <span>
              <strong>{language === "vi" ? "Giá được xác minh an toàn" : "Server-verified pricing"}</strong>
              <small>
                {language === "vi"
                  ? "Tự động áp dụng khuyến mãi tốt nhất cho đơn hàng."
                  : "Automatically applying the best promotion to your order."}
              </small>
            </span>
          </div>
        </aside>
      </div>
    </main>
  );
}

function Field({
  id,
  label,
  error,
  wide = false,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className={`form-field ${wide ? "wide" : ""}`} htmlFor={id}>
      <span>{label}</span>
      {children}
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}
