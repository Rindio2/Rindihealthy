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
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { calculateCartTotals } from "@/lib/pricing";
import { formatVnd } from "@/lib/utils/format";
import {
  checkoutSchema,
  type CheckoutInput,
} from "@/lib/validation/checkout";
import { useCartStore } from "@/stores/cart-store";
import type { OrderRecord } from "@/types/order";

const DEFAULT_DELIVERY_DATE = new Date(Date.now() + 2 * 86_400_000)
  .toISOString()
  .slice(0, 10);

export function CheckoutForm() {
  const router = useRouter();
  const { items, discountCode, clearCart } = useCartStore();
  const [serverError, setServerError] = useState("");
  const totals = useMemo(
    () => calculateCartTotals(items, discountCode),
    [items, discountCode],
  );
  const minDate = DEFAULT_DELIVERY_DATE;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutInput>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      customerName: "",
      phone: "",
      email: "",
      line1: "",
      ward: "",
      district: "",
      province: "TP. Hồ Chí Minh",
      note: "",
      deliveryDate: items[0]?.deliveryDate || minDate,
      paymentMethod: "COD",
      discountCode,
    },
  });

  async function submit(values: CheckoutInput) {
    setServerError("");
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          checkout: { ...values, discountCode },
          items,
        }),
      });
      const result = (await response.json()) as {
        ok: boolean;
        data?: OrderRecord;
        error?: { message: string };
      };
      if (!response.ok || !result.data) {
        setServerError(
          result.error?.message ?? "Không thể hoàn tất đơn hàng. Vui lòng thử lại.",
        );
        return;
      }
      localStorage.setItem(
        `ginger-spark-order-${result.data.orderCode}`,
        JSON.stringify(result.data),
      );
      clearCart();
      router.push(`/order-success/${result.data.orderCode}`);
    } catch {
      setServerError("Kết nối bị gián đoạn. Vui lòng thử lại.");
    }
  }

  if (items.length === 0) {
    return (
      <main className="empty-checkout">
        <PackageCheck />
        <h1>Giỏ hàng chưa có sản phẩm</h1>
        <p>Chọn một công thức trước khi đến bước thanh toán.</p>
        <Link className="button button-orange" href="/customize">
          Tạo công thức <ArrowRight size={17} />
        </Link>
      </main>
    );
  }

  return (
    <main className="checkout-page">
      <div className="checkout-heading">
        <Link href="/" className="text-link">
          <ArrowLeft size={17} /> Tiếp tục khám phá
        </Link>
        <span className="eyebrow">Checkout mô phỏng</span>
        <h1>Sắp xong rồi. Chọn nơi cú bật sẽ đến.</h1>
        <p>
          Thông tin được dùng để mô phỏng đơn hàng trong bản demo này.
        </p>
      </div>

      <div className="checkout-shell">
        <form className="checkout-form" onSubmit={handleSubmit(submit)} noValidate>
          {serverError && (
            <div className="form-error-summary" role="alert">
              <strong>Chưa thể tạo đơn</strong>
              <span>{serverError}</span>
            </div>
          )}

          <fieldset>
            <legend>
              <span>01</span>
              Thông tin người nhận
            </legend>
            <div className="form-grid">
              <Field
                id="customerName"
                label="Họ và tên"
                error={errors.customerName?.message}
              >
                <input
                  id="customerName"
                  autoComplete="name"
                  {...register("customerName")}
                  aria-invalid={Boolean(errors.customerName)}
                />
              </Field>
              <Field id="phone" label="Số điện thoại" error={errors.phone?.message}>
                <input
                  id="phone"
                  inputMode="tel"
                  autoComplete="tel"
                  {...register("phone")}
                  aria-invalid={Boolean(errors.phone)}
                />
              </Field>
              <Field
                id="email"
                label="Email xác nhận"
                error={errors.email?.message}
                wide
              >
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  {...register("email")}
                  aria-invalid={Boolean(errors.email)}
                />
              </Field>
            </div>
          </fieldset>

          <fieldset>
            <legend>
              <span>02</span>
              Địa chỉ giao hàng
            </legend>
            <div className="form-grid">
              <Field id="line1" label="Số nhà, tên đường" error={errors.line1?.message} wide>
                <div className="input-with-icon">
                  <MapPin size={17} />
                  <input
                    id="line1"
                    autoComplete="street-address"
                    {...register("line1")}
                    aria-invalid={Boolean(errors.line1)}
                  />
                </div>
              </Field>
              <Field id="ward" label="Phường / xã" error={errors.ward?.message}>
                <input id="ward" {...register("ward")} aria-invalid={Boolean(errors.ward)} />
              </Field>
              <Field id="district" label="Quận / huyện" error={errors.district?.message}>
                <input id="district" {...register("district")} aria-invalid={Boolean(errors.district)} />
              </Field>
              <Field id="province" label="Tỉnh / thành" error={errors.province?.message}>
                <input id="province" {...register("province")} aria-invalid={Boolean(errors.province)} />
              </Field>
              <Field id="deliveryDate" label="Ngày giao" error={errors.deliveryDate?.message}>
                <input
                  id="deliveryDate"
                  type="date"
                  min={minDate}
                  {...register("deliveryDate")}
                  aria-invalid={Boolean(errors.deliveryDate)}
                />
              </Field>
              <Field id="note" label="Ghi chú (không bắt buộc)" error={errors.note?.message} wide>
                <textarea id="note" rows={3} {...register("note")} />
              </Field>
            </div>
          </fieldset>

          <fieldset>
            <legend>
              <span>03</span>
              Phương thức thanh toán
            </legend>
            <div className="payment-options">
              <label>
                <input type="radio" value="COD" {...register("paymentMethod")} />
                <span><Truck /><b>Thanh toán khi nhận hàng</b><small>COD mô phỏng · thanh toán khi đơn đến</small></span>
              </label>
              <label>
                <input type="radio" value="BANK_TRANSFER" {...register("paymentMethod")} />
                <span><CreditCard /><b>Chuyển khoản mô phỏng</b><small>Không phát sinh giao dịch ngân hàng thật</small></span>
              </label>
            </div>
          </fieldset>

          <button
            className="button button-orange submit-order"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Đang tạo đơn…" : "Xác nhận đặt hàng"}
            {!isSubmitting && <ArrowRight size={18} />}
          </button>
          <p className="secure-note">
            <LockKeyhole size={15} /> Dữ liệu thanh toán thật không được thu thập
            trong bản demo.
          </p>
        </form>

        <aside className="checkout-summary">
          <span className="eyebrow">Đơn của bạn</span>
          <h2>{items.length} công thức</h2>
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
                    {item.bottleCount} chai × {item.quantity}
                  </span>
                  <small>
                    {item.ingredientNames.length
                      ? `+ ${item.ingredientNames.join(", ")}`
                      : item.productName}
                  </small>
                </div>
                <b>{formatVnd(item.unitPrice * item.quantity)}</b>
              </article>
            ))}
          </div>
          <dl className="checkout-totals">
            <div><dt>Tạm tính</dt><dd>{formatVnd(totals.subtotal)}</dd></div>
            <div><dt>Giao hàng</dt><dd>{totals.shippingFee ? formatVnd(totals.shippingFee) : "Miễn phí"}</dd></div>
            {totals.discount > 0 && <div><dt>GINGER10</dt><dd>−{formatVnd(totals.discount)}</dd></div>}
            <div><dt>Tổng cộng</dt><dd>{formatVnd(totals.total)}</dd></div>
          </dl>
          <div className="summary-assurance">
            <CheckCircle2 />
            <span><strong>Giá được xác minh ở server</strong><small>Tổng tiền từ trình duyệt không được tin cậy.</small></span>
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
