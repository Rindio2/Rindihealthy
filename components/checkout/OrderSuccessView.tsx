"use client";

import Link from "next/link";
import {
  ArrowRight,
  Check,
  Clipboard,
  PackageCheck,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";
import { formatDateVi, formatVnd } from "@/lib/utils/format";
import type { OrderRecord } from "@/types/order";

export function OrderSuccessView({ code }: { code: string }) {
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function loadOrder() {
      await Promise.resolve();
      const local = localStorage.getItem(`ginger-spark-order-${code}`);
      if (local) {
        try {
          setOrder(JSON.parse(local) as OrderRecord);
        } catch {}
      }
      const response = await fetch(`/api/orders/${code}`).catch(() => null);
      if (!response?.ok) return;
      const result = (await response.json()) as { data?: OrderRecord };
      if (result.data) setOrder(result.data);
    }
    void loadOrder();
  }, [code]);

  async function copyCode() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <main className="success-page">
      <section className="success-hero">
        <div className="success-burst" aria-hidden="true">
          <Sparkles />
          <PackageCheck />
        </div>
        <span className="success-check"><Check /></span>
        <span className="eyebrow">Đơn hàng đã được ghi nhận</span>
        <h1>Cú bật đang trên đường.</h1>
        <p>
          Cảm ơn bạn đã pha cùng GINGER SPARK. Đây là checkout mô phỏng, không có
          thanh toán thật được thực hiện.
        </p>
        <button className="order-code" type="button" onClick={copyCode}>
          <span>Mã đơn</span>
          <strong>{code}</strong>
          {copied ? <Check size={17} /> : <Clipboard size={17} />}
        </button>
      </section>

      {order ? (
        <section className="success-card">
          <div className="success-card-header">
            <div>
              <span>Giao đến</span>
              <strong>{order.customerName}</strong>
              <p>
                {order.shippingAddressSnapshot.line1},{" "}
                {order.shippingAddressSnapshot.ward},{" "}
                {order.shippingAddressSnapshot.district},{" "}
                {order.shippingAddressSnapshot.province}
              </p>
            </div>
            <div>
              <span>Ngày giao dự kiến</span>
              <strong>{formatDateVi(order.deliveryDate)}</strong>
            </div>
          </div>
          <div className="success-items">
            {order.items.map((item) => (
              <article key={item.id}>
                <span style={{ background: item.liquidColor }} />
                <div>
                  <strong>{item.recipeName}</strong>
                  <small>{item.bottleCount} chai · {item.quantity} gói</small>
                </div>
                <b>{formatVnd(item.unitPrice * item.quantity)}</b>
              </article>
            ))}
          </div>
          <div className="success-total">
            <span>Tổng thanh toán</span>
            <strong>{formatVnd(order.totals.total)}</strong>
          </div>
        </section>
      ) : (
        <div className="order-loading" role="status">
          Đang tải tóm tắt đơn hàng…
        </div>
      )}

      <div className="success-actions">
        <Link className="button button-dark" href="/products">
          Tiếp tục khám phá <ArrowRight size={17} />
        </Link>
        <Link className="text-link" href="/customize">
          Pha thêm một công thức
        </Link>
      </div>
    </main>
  );
}
