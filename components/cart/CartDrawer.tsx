"use client";

import Link from "next/link";
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { calculateCartTotals } from "@/lib/pricing";
import { formatDateVi, formatVnd } from "@/lib/utils/format";
import { useCartStore } from "@/stores/cart-store";

export function CartDrawer() {
  const {
    items,
    discountCode,
    isOpen,
    setOpen,
    updateQuantity,
    removeItem,
    setDiscountCode,
  } = useCartStore();
  const [code, setCode] = useState(discountCode ?? "");
  const [message, setMessage] = useState("");
  const [validating, setValidating] = useState(false);
  const totals = useMemo(
    () => calculateCartTotals(items, discountCode),
    [items, discountCode],
  );

  async function validateDiscount() {
    setValidating(true);
    setMessage("");
    try {
      const response = await fetch("/api/discounts/validate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code, subtotal: totals.subtotal }),
      });
      const result = (await response.json()) as {
        ok: boolean;
        error?: { message: string };
      };
      if (!response.ok) {
        setDiscountCode(undefined);
        setMessage(result.error?.message ?? "Không thể áp dụng mã.");
        return;
      }
      setDiscountCode(code.trim().toUpperCase());
      setMessage("Đã áp dụng GINGER10: giảm 10%.");
    } catch {
      setMessage("Không thể kiểm tra mã lúc này.");
    } finally {
      setValidating(false);
    }
  }

  if (!isOpen) return null;

  return (
    <div className="drawer-shell" role="dialog" aria-modal="true" aria-label="Giỏ hàng">
      <button
        className="drawer-backdrop"
        type="button"
        aria-label="Đóng giỏ hàng"
        onClick={() => setOpen(false)}
      />
      <aside className="cart-drawer">
        <div className="drawer-header">
          <div>
            <span className="eyebrow">Giỏ của bạn</span>
            <h2>{items.length ? `${items.length} lựa chọn` : "Đang trống"}</h2>
          </div>
          <button
            className="icon-button"
            type="button"
            aria-label="Đóng"
            onClick={() => setOpen(false)}
          >
            <X size={21} />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="empty-cart">
            <span className="empty-cart-icon">
              <ShoppingBag />
            </span>
            <h3>Chưa có cú bật nào</h3>
            <p>Tạo công thức mang đúng tên và đúng gu của bạn.</p>
            <Link
              className="button button-orange"
              href="/customize"
              onClick={() => setOpen(false)}
            >
              Bắt đầu pha
            </Link>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {items.map((item) => (
                <article className="cart-line" key={item.id}>
                  <div
                    className="mini-bottle"
                    style={{ "--liquid": item.liquidColor } as React.CSSProperties}
                    aria-hidden="true"
                  >
                    <span>{item.recipeName.slice(0, 12)}</span>
                  </div>
                  <div className="cart-line-content">
                    <div className="cart-line-title">
                      <div>
                        <h3>{item.recipeName}</h3>
                        <p>
                          {item.bottleCount} chai ·{" "}
                          {item.deliveryType === "SUBSCRIPTION"
                            ? "Định kỳ"
                            : "Một lần"}
                        </p>
                      </div>
                      <button
                        className="text-icon-button"
                        type="button"
                        aria-label={`Xóa ${item.recipeName}`}
                        onClick={() => removeItem(item.id)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    {item.ingredientNames.length > 0 && (
                      <p className="cart-ingredients">
                        + {item.ingredientNames.join(", ")}
                      </p>
                    )}
                    <p className="cart-delivery">
                      Giao {formatDateVi(item.deliveryDate)}
                    </p>
                    <div className="cart-line-footer">
                      <div className="quantity-control">
                        <button
                          type="button"
                          aria-label="Giảm số lượng"
                          onClick={() =>
                            updateQuantity(item.id, item.quantity - 1)
                          }
                        >
                          <Minus size={14} />
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          aria-label="Tăng số lượng"
                          onClick={() =>
                            updateQuantity(item.id, item.quantity + 1)
                          }
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                      <strong>{formatVnd(item.unitPrice * item.quantity)}</strong>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <div className="discount-box">
              <label htmlFor="discount-code">
                <Tag size={16} /> Mã ưu đãi
              </label>
              <div>
                <input
                  id="discount-code"
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  placeholder="GINGER10"
                />
                <button
                  type="button"
                  disabled={validating || !code.trim()}
                  onClick={validateDiscount}
                >
                  {validating ? "Đang kiểm tra" : "Áp dụng"}
                </button>
              </div>
              {message && <p role="status">{message}</p>}
            </div>

            <div className="cart-totals">
              <div>
                <span>Tạm tính</span>
                <span>{formatVnd(totals.subtotal)}</span>
              </div>
              <div>
                <span>Phí giao hàng</span>
                <span>
                  {totals.shippingFee ? formatVnd(totals.shippingFee) : "Miễn phí"}
                </span>
              </div>
              {totals.discount > 0 && (
                <div className="discount-row">
                  <span>Ưu đãi</span>
                  <span>−{formatVnd(totals.discount)}</span>
                </div>
              )}
              <div className="cart-total-final">
                <span>Tổng cộng</span>
                <strong>{formatVnd(totals.total)}</strong>
              </div>
            </div>
            <Link
              className="button button-dark checkout-button"
              href="/checkout"
              onClick={() => setOpen(false)}
            >
              Thanh toán <ArrowRight size={18} />
            </Link>
          </>
        )}
      </aside>
    </div>
  );
}
