"use client";

import Link from "next/link";
import {
  ArrowRight,
  Check,
  Clipboard,
  PackageCheck,
  Sparkles,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getRecentOrder } from "@/lib/orders/session";
import { useTranslation } from "@/lib/i18n";
import type { OrderRecord } from "@/types/order";

export function OrderSuccessView({ code }: { code: string }) {
  const { t, formatPrice, formatDate, language } = useTranslation();
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    },
    [],
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    async function loadOrder() {
      const recentOrder = getRecentOrder(code);
      if (recentOrder) setOrder(recentOrder);

      try {
        const response = recentOrder?.phone
          ? await fetch("/api/orders/lookup", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ code, phone: recentOrder.phone }),
              cache: "no-store",
            })
          : await fetch(`/api/orders/${encodeURIComponent(code)}`, {
              cache: "no-store",
            });
        if (!response.ok) {
          if (!recentOrder) {
            setLoadError(
              language === "vi"
                ? "Không thể tải chi tiết đơn. Hãy tra cứu bằng mã đơn tại trang Đơn hàng."
                : "Unable to load order details. Please lookup by order code in My Orders."
            );
          }
          return;
        }
        const result = (await response.json()) as { data?: OrderRecord };
        if (result.data) setOrder(result.data);
      } catch {
        if (!recentOrder) {
          setLoadError(
            language === "vi"
              ? "Kết nối bị gián đoạn. Bạn có thể tra cứu đơn hàng sau."
              : "Connection interrupted. You can track this order later."
          );
        }
      } finally {
        setLoading(false);
      }
    }
    void loadOrder();
  }, [code, language]);

  async function copyCode() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <main className="success-page">
      <section className="success-hero">
        <div className="success-burst" aria-hidden="true">
          <Sparkles />
          <PackageCheck />
        </div>
        <span className="success-check"><Check /></span>
        <span className="eyebrow">{t.orderSuccess.subtitle}</span>
        <h1>{t.orderSuccess.title}</h1>
        <p>{t.orderSuccess.estimatedDelivery}</p>
        <button className="order-code" type="button" onClick={copyCode}>
          <span>{t.orderSuccess.orderCodeLabel}</span>
          <strong>{code}</strong>
          {copied ? <Check size={17} /> : <Clipboard size={17} />}
        </button>
      </section>

      {order ? (
        <section className="success-card">
          <div className="success-card-header">
            <div>
              <span>{language === "vi" ? "Giao đến" : "Deliver to"}</span>
              <strong>{order.customerName}</strong>
              <p>
                {order.shippingAddressSnapshot.line1},{" "}
                {order.shippingAddressSnapshot.ward},{" "}
                {order.shippingAddressSnapshot.district},{" "}
                {order.shippingAddressSnapshot.province}
              </p>
            </div>
            <div>
              <span>{t.checkout.deliveryDate}</span>
              <strong>{formatDate(order.deliveryDate)}</strong>
            </div>
          </div>
          <div className="success-items">
            {order.items.map((item) => (
              <article key={item.id}>
                <span style={{ background: item.liquidColor }} />
                <div>
                  <strong>{item.recipeName}</strong>
                  <small>{item.bottleCount} {t.common.bottle} · {item.quantity} {t.common.pack}</small>
                </div>
                <b>{formatPrice(item.unitPrice * item.quantity)}</b>
              </article>
            ))}
          </div>
          <div className="success-total">
            <span>{t.common.total}</span>
            <strong>{formatPrice(order.totals.total)}</strong>
          </div>
        </section>
      ) : loading ? (
        <div className="order-loading" role="status">
          {t.common.loading}
        </div>
      ) : (
        <div className="order-loading" role="alert">
          {loadError || t.common.error}
        </div>
      )}

      <div className="success-actions">
        <Link className="button button-orange" href="/orders">
          {t.orderSuccess.viewOrdersBtn} <ArrowRight size={17} />
        </Link>
        <Link className="button button-dark" href="/products">
          {t.orderSuccess.continueShoppingBtn}
        </Link>
        <Link className="text-link" href="/customize">
          {t.home.customizerTeaser.cta}
        </Link>
      </div>
    </main>
  );
}
