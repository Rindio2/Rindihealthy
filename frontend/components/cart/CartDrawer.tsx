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
import { useEffect, useMemo, useRef, useState } from "react";
import { MAX_ITEM_QUANTITY } from "@/features/cart/cart-domain";
import { calculateCartTotals } from "@/lib/pricing";
import { useCartStore } from "@/stores/cart-store";
import { activateFocusTrap } from "@/lib/utils/modal";
import { useTranslation } from "@/lib/i18n";

export function CartDrawer() {
  const { t, formatPrice, formatDate } = useTranslation();
  const items = useCartStore((state) => state.items);
  const discountCode = useCartStore((state) => state.discountCode);
  const isOpen = useCartStore((state) => state.isOpen);
  const setOpen = useCartStore((state) => state.setOpen);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const setDiscountCode = useCartStore((state) => state.setDiscountCode);
  const [code, setCode] = useState(discountCode ?? "");
  const [message, setMessage] = useState("");
  const [validating, setValidating] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  const drawerRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const totals = useMemo(
    () => calculateCartTotals(items, discountCode),
    [items, discountCode],
  );

  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    setIsClosing(!isOpen);
  }

  useEffect(() => {
    if (!isClosing) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const timer = window.setTimeout(
      () => setIsClosing(false),
      reduced ? 0 : 350,
    );
    return () => window.clearTimeout(timer);
  }, [isClosing]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const drawer = drawerRef.current;
    if (!drawer) return;

    return activateFocusTrap({
      container: drawer,
      initialFocus: closeButtonRef.current,
      onEscape: () => setOpen(false),
    });
  }, [isOpen, setOpen]);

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
        setMessage(result.error?.message ?? t.common.error);
        return;
      }
      setDiscountCode(code.trim().toUpperCase());
      setMessage(`${t.checkout.discountApplied}: GINGER10 (-10%)`);
    } catch {
      setMessage(t.common.error);
    } finally {
      setValidating(false);
    }
  }

  if (!isOpen && !isClosing) return null;

  return (
    <div className={`drawer-shell ${isClosing ? "is-closing" : "is-open"}`}>
      <button
        className="drawer-backdrop"
        type="button"
        aria-label={t.common.close}
        disabled={isClosing}
        onClick={() => setOpen(false)}
      />
      <aside
        className="cart-drawer"
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label={t.cart.title}
        tabIndex={-1}
      >
        <div className="drawer-header">
          <div>
            <span className="eyebrow">{t.cart.title}</span>
            <h2>
              {items.length
                ? `${items.length} ${t.cart.itemsCount}`
                : t.cart.emptyTitle}
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            className="icon-button"
            type="button"
            aria-label={t.common.close}
            disabled={isClosing}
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
            <h3>{t.cart.emptyTitle}</h3>
            <p>{t.cart.emptySubtitle}</p>
            <Link
              className="button button-orange"
              href="/customize"
              onClick={() => setOpen(false)}
            >
              {t.home.customizerTeaser.cta}
            </Link>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {items.map((item, index) => (
                <article
                  className="cart-line"
                  key={item.id}
                  style={{ "--line-index": index } as React.CSSProperties}
                >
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
                          {item.bottleCount} {t.common.bottle} ·{" "}
                          {item.deliveryType === "SUBSCRIPTION"
                            ? t.products.weeklyPack
                            : t.products.singleShot}
                        </p>
                      </div>
                      <button
                        className="text-icon-button"
                        type="button"
                        aria-label={`${t.common.delete} ${item.recipeName}`}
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
                      {formatDate(item.deliveryDate)}
                    </p>
                    <div className="cart-line-footer">
                      <div className="quantity-control">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() =>
                            updateQuantity(item.id, item.quantity - 1)
                          }
                        >
                          <Minus size={14} />
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          disabled={item.quantity >= MAX_ITEM_QUANTITY}
                          onClick={() =>
                            updateQuantity(item.id, item.quantity + 1)
                          }
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                      <strong>{formatPrice(item.unitPrice * item.quantity)}</strong>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <div className="discount-box">
              <label htmlFor="discount-code">
                <Tag size={16} /> {t.checkout.discountTitle}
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
                  {validating ? t.common.loading : t.checkout.applyDiscount}
                </button>
              </div>
              {message && <p role="status">{message}</p>}
            </div>

            <div className="cart-totals">
              <div>
                <span>{t.cart.subtotal}</span>
                <span>{formatPrice(totals.subtotal)}</span>
              </div>
              <div>
                <span>{t.common.shipping}</span>
                <span>
                  {totals.shippingFee ? formatPrice(totals.shippingFee) : t.common.free}
                </span>
              </div>
              {totals.discount > 0 && (
                <div className="discount-row">
                  <span>{t.common.discount}</span>
                  <span>−{formatPrice(totals.discount)}</span>
                </div>
              )}
              <div className="cart-total-final">
                <span>{t.common.total}</span>
                <strong>{formatPrice(totals.total)}</strong>
              </div>
            </div>
            <Link
              className="button button-dark checkout-button"
              href="/checkout"
              onClick={() => setOpen(false)}
            >
              {t.cart.checkoutBtn} <ArrowRight size={18} />
            </Link>
          </>
        )}
      </aside>
    </div>
  );
}
