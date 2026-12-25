"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Package,
  Clock,
  CheckCircle2,
  Truck,
  XCircle,
  AlertTriangle,
  ChevronRight,
  Phone,
  MapPin,
  Calendar,
  Sparkles,
  Search,
  RefreshCw,
  Info,
  Copy,
  Check,
} from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { useTranslation } from "@/lib/i18n";
import { activateFocusTrap } from "@/lib/utils/modal";
import type { OrderRecord, OrderStatus } from "@/types/order";

export function CustomerOrdersView() {
  const { t, formatPrice, formatDate, language } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const openAuthModal = useAuthStore((state) => state.openAuthModal);
  const checkSession = useAuthStore((state) => state.checkSession);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    },
    [],
  );
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  // Guest lookup state
  const [guestPhone, setGuestPhone] = useState("");
  const [guestCode, setGuestCode] = useState("");
  const [lookupError, setLookupError] = useState("");
  const [verifiedGuestPhone, setVerifiedGuestPhone] = useState("");

  // Cancel order modal
  const [cancelModalOrder, setCancelModalOrder] = useState<OrderRecord | null>(null);
  const [cancelReason, setCancelReason] = useState(language === "vi" ? "Đổi ý không muốn đặt nữa" : "Changed mind");
  const [customReason, setCustomReason] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");

  // Selected Order for Detail Modal
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const orderModalRef = useRef<HTMLDivElement>(null);
  const orderModalCloseRef = useRef<HTMLButtonElement>(null);

  const statusConfig: Record<
    OrderStatus,
    { label: string; color: string; bg: string; icon: React.ComponentType<{ size?: number }> }
  > = {
    PENDING: {
      label: t.orders.statusPending,
      color: "#D97706",
      bg: "#FEF3C7",
      icon: Clock,
    },
    CONFIRMED: {
      label: t.orders.statusConfirmed,
      color: "#2563EB",
      bg: "#DBEAFE",
      icon: CheckCircle2,
    },
    PREPARING: {
      label: t.orders.statusPreparing,
      color: "#C2410C",
      bg: "#FFEDD5",
      icon: Sparkles,
    },
    SHIPPING: {
      label: t.orders.statusShipping,
      color: "#7C3AED",
      bg: "#EDE9FE",
      icon: Truck,
    },
    COMPLETED: {
      label: t.orders.statusCompleted,
      color: "#059669",
      bg: "#D1FAE5",
      icon: CheckCircle2,
    },
    CANCELLED: {
      label: t.orders.statusCancelled,
      color: "#DC2626",
      bg: "#FEE2E2",
      icon: XCircle,
    },
  };

  const progressSteps: Array<{ key: OrderStatus; label: string; desc: string }> = language === "vi" ? [
    { key: "PENDING", label: "Đặt hàng", desc: "Đã ghi nhận đơn" },
    { key: "CONFIRMED", label: "Xác nhận", desc: "Đơn đã được xác nhận" },
    { key: "PREPARING", label: "Pha chế", desc: "Bếp đang chuẩn bị đơn" },
    { key: "SHIPPING", label: "Đang giao", desc: "Đang trên đường đến bạn" },
    { key: "COMPLETED", label: "Thành công", desc: "Đã nhận ginger shot" },
  ] : [
    { key: "PENDING", label: "Placed", desc: "Order recorded" },
    { key: "CONFIRMED", label: "Confirmed", desc: "Order confirmed" },
    { key: "PREPARING", label: "Brewing", desc: "Kitchen is preparing" },
    { key: "SHIPPING", label: "Shipping", desc: "On the way" },
    { key: "COMPLETED", label: "Delivered", desc: "Delivered successfully" },
  ];

  const cancelReasons = language === "vi" ? [
    "Đổi ý không muốn đặt nữa",
    "Đặt trùng hoặc đặt nhầm số lượng",
    "Muốn thay đổi công thức / nguyên liệu khác",
    "Muốn thay đổi địa chỉ hoặc ngày giao hàng",
    "Khác",
  ] : [
    "Changed mind",
    "Duplicate or wrong quantity",
    "Want to customize different recipe",
    "Want to change delivery address or date",
    "Other",
  ];

  const fetchOrders = useCallback(async () => {
    try {
      setRefreshing(true);
      const res = await fetch("/api/orders/my-orders");
      if (res.status === 401) {
        setOrders([]);
        await checkSession();
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (data.ok && Array.isArray(data.data.orders)) {
          setOrders(data.data.orders);
        }
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [checkSession]);

  useEffect(() => {
    if (user) {
      const task = window.setTimeout(() => void fetchOrders(), 0);
      return () => window.clearTimeout(task);
    } else {
      const task = window.setTimeout(() => setLoading(false), 0);
      return () => window.clearTimeout(task);
    }
  }, [user, fetchOrders]);

  useEffect(() => {
    if (!cancelModalOrder && !selectedOrder) return;
    const modal = orderModalRef.current;
    if (!modal) return;

    return activateFocusTrap({
      container: modal,
      initialFocus: orderModalCloseRef.current,
      onEscape: () => {
        setCancelModalOrder(null);
        setSelectedOrder(null);
      },
    });
  }, [cancelModalOrder, selectedOrder]);

  async function handleGuestLookup(e: React.FormEvent) {
    e.preventDefault();
    setLookupError("");
    setLoading(true);

    try {
      const code = guestCode.trim().toUpperCase();
      const phone = guestPhone.trim();
      if (!code || !phone) {
        setLookupError(language === "vi" ? "Vui lòng nhập cả mã đơn hàng và số điện thoại." : "Please enter both order code and phone.");
        return;
      }

      const res = await fetch("/api/orders/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, phone }),
      });
      const data = await res.json();
      if (res.ok && data.ok && data.data) {
        setOrders([data.data]);
        setVerifiedGuestPhone(phone);
      } else {
        setLookupError(data.error?.message || (language === "vi" ? "Không tìm thấy đơn hàng." : "Order not found."));
        setOrders([]);
        setVerifiedGuestPhone("");
      }
    } catch {
      setLookupError(language === "vi" ? "Lỗi kết nối tra cứu." : "Lookup connection error.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCancelOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!cancelModalOrder) return;
    setCancelling(true);
    setCancelError("");

    const isOther = cancelReason === "Khác" || cancelReason === "Other";
    const finalReason =
      isOther && customReason.trim()
        ? customReason.trim()
        : cancelReason;

    try {
      const res = await fetch(`/api/orders/${cancelModalOrder.orderCode}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: finalReason,
          ...(!user && verifiedGuestPhone
            ? { phone: verifiedGuestPhone }
            : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setCancelError(data.error?.message || (language === "vi" ? "Không thể huỷ đơn lúc này." : "Cannot cancel order at this moment."));
        return;
      }

      // Update local state
      setOrders((prev) =>
        prev.map((o) =>
          o.orderCode === cancelModalOrder.orderCode
            ? {
                ...o,
                status: "CANCELLED",
                cancelReason: finalReason,
                cancelledAt: new Date().toISOString(),
              }
            : o,
        ),
      );

      if (selectedOrder?.orderCode === cancelModalOrder.orderCode) {
        setSelectedOrder((prev) =>
          prev
            ? {
                ...prev,
                status: "CANCELLED",
                cancelReason: finalReason,
                cancelledAt: new Date().toISOString(),
              }
            : null,
        );
      }

      setCancelModalOrder(null);
    } catch {
      setCancelError(language === "vi" ? "Lỗi kết nối khi gửi yêu cầu huỷ đơn." : "Connection error when requesting cancellation.");
    } finally {
      setCancelling(false);
    }
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text);
    setCopiedCode(text);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedCode(null), 2000);
  }

  function getStepIndex(status: OrderStatus): number {
    switch (status) {
      case "PENDING":
        return 0;
      case "CONFIRMED":
        return 1;
      case "PREPARING":
        return 2;
      case "SHIPPING":
        return 3;
      case "COMPLETED":
        return 4;
      case "CANCELLED":
        return -1;
      default:
        return 0;
    }
  }

  const filteredOrders = orders.filter((order) => {
    const matchesStatus =
      statusFilter === "ALL" || order.status === statusFilter;

    return matchesStatus;
  });

  return (
    <div className="customer-orders-container">
      {/* Header Banner */}
      <section className="orders-hero-banner">
        <div className="orders-hero-content">
          <span className="eyebrow">GINGER SPARK PORTAL</span>
          <h1>{t.orders.title}</h1>
          <p>{t.orders.subtitle}</p>

          {!user && (
            <div className="guest-auth-prompt">
              <Info size={18} />
              <span>
                {language === "vi"
                  ? "Bạn chưa đăng nhập. Đăng nhập ngay để tự động đồng bộ tất cả đơn hàng đã đặt."
                  : "You are browsing as guest. Log in to sync all your orders automatically."}
              </span>
              <button
                type="button"
                className="button button-dark header-cta"
                onClick={() => openAuthModal("login")}
              >
                {t.auth.loginBtn}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Guest Lookup Box if not logged in */}
      {!user && (
        <section className="guest-lookup-card">
          <h3>{t.orders.lookupTitle}</h3>
          <p>{t.orders.lookupSubtitle}</p>
          <form className="guest-lookup-form" onSubmit={handleGuestLookup}>
            <div className="lookup-inputs">
              <div className="lookup-field">
                <Search size={18} />
                <label className="sr-only" htmlFor="guest-order-code">
                  {t.orders.orderCodePlaceholder}
                </label>
                <input
                  id="guest-order-code"
                  type="text"
                  placeholder={t.orders.orderCodePlaceholder}
                  value={guestCode}
                  onChange={(e) => setGuestCode(e.target.value.toUpperCase())}
                  autoComplete="off"
                />
              </div>
              <div className="lookup-field">
                <Phone size={18} />
                <label className="sr-only" htmlFor="guest-order-phone">
                  {t.orders.phonePlaceholder}
                </label>
                <input
                  id="guest-order-phone"
                  type="tel"
                  placeholder={t.orders.phonePlaceholder}
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  autoComplete="tel"
                />
              </div>
            </div>
            <button
              type="submit"
              className="button button-orange lookup-btn"
              disabled={loading}
            >
              {loading ? t.common.loading : t.orders.lookupBtn}
            </button>
          </form>
          {lookupError && (
            <div className="lookup-error-msg">
              <AlertTriangle size={16} />
              <span>{lookupError}</span>
            </div>
          )}
        </section>
      )}

      {/* Filters & Actions Bar */}
      <section className="orders-filter-bar">
        <div className="orders-status-tabs">
          {[
            { key: "ALL", label: `${t.orders.filterAll} (${orders.length})` },
            {
              key: "PENDING",
              label: `${t.orders.statusPending} (${orders.filter((o) => o.status === "PENDING").length})`,
            },
            {
              key: "CONFIRMED",
              label: `${t.orders.statusConfirmed} (${orders.filter((o) => o.status === "CONFIRMED").length})`,
            },
            {
              key: "PREPARING",
              label: `${t.orders.statusPreparing} (${orders.filter((o) => o.status === "PREPARING").length})`,
            },
            {
              key: "SHIPPING",
              label: `${t.orders.statusShipping} (${orders.filter((o) => o.status === "SHIPPING").length})`,
            },
            {
              key: "COMPLETED",
              label: `${t.orders.statusCompleted} (${orders.filter((o) => o.status === "COMPLETED").length})`,
            },
            {
              key: "CANCELLED",
              label: `${t.orders.statusCancelled} (${orders.filter((o) => o.status === "CANCELLED").length})`,
            },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`order-tab-btn ${statusFilter === tab.key ? "active" : ""}`}
              onClick={() => setStatusFilter(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {user && (
          <button
            type="button"
            className="orders-refresh-btn"
            onClick={() => void fetchOrders()}
            disabled={refreshing}
          >
            <RefreshCw size={15} className={refreshing ? "spin-animate" : ""} />
            <span>{language === "vi" ? "Làm mới" : "Refresh"}</span>
          </button>
        )}
      </section>

      {/* Orders List */}
      <section className="orders-list-section">
        {loading ? (
          <div className="orders-loading-state">
            <RefreshCw size={36} className="spin-animate" />
            <p>{t.common.loading}</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="orders-empty-state">
            <Package size={52} strokeWidth={1.2} />
            <h3>{t.orders.noOrders}</h3>
            <p>
              {statusFilter !== "ALL"
                ? (language === "vi" ? "Không tìm thấy đơn hàng nào ở trạng thái này." : "No orders found in this filter.")
                : t.orders.noOrdersDesc}
            </p>
            <Link className="button button-orange" href="/customize">
              <Sparkles size={16} /> {t.home.customizerTeaser.cta}
            </Link>
          </div>
        ) : (
          <div className="orders-cards-grid">
            {filteredOrders.map((order) => {
              const statusInfo =
                statusConfig[order.status] || statusConfig.PENDING;
              const stepIdx = getStepIndex(order.status);
              const canCancel =
                order.status === "PENDING" || order.status === "CONFIRMED";

              return (
                <article key={order.orderCode} className="user-order-card">
                  {/* Card Header */}
                  <div className="order-card-header">
                    <div className="order-code-group">
                      <span className="order-code-text">
                        {order.orderCode}
                      </span>
                      <button
                        type="button"
                        className="btn-copy-code"
                        onClick={() => copyToClipboard(order.orderCode)}
                        title={language === "vi" ? "Sao chép mã đơn" : "Copy code"}
                        aria-label={language === "vi" ? `Sao chép mã đơn ${order.orderCode}` : `Copy order code ${order.orderCode}`}
                      >
                        {copiedCode === order.orderCode ? (
                          <Check size={13} color="#059669" />
                        ) : (
                          <Copy size={13} />
                        )}
                      </button>
                    </div>

                    <div className="order-meta-badges">
                      <span
                        className="order-status-badge"
                        style={{
                          color: statusInfo.color,
                          backgroundColor: statusInfo.bg,
                        }}
                      >
                        <statusInfo.icon size={14} />
                        <span>{statusInfo.label}</span>
                      </span>

                      <span className="order-date-badge">
                        <Calendar size={13} />
                        {formatDate(order.createdAt)}
                      </span>
                    </div>
                  </div>

                  {/* Order Progress Stepper (if not cancelled) */}
                  {order.status !== "CANCELLED" ? (
                    <div className="order-stepper-box">
                      <div className="stepper-progress-track">
                        <div
                          className="stepper-progress-fill"
                          style={{
                            width: `${(stepIdx / (progressSteps.length - 1)) * 100}%`,
                          }}
                        />
                      </div>

                      <div className="stepper-nodes">
                        {progressSteps.map((step, idx) => {
                          const isDone = stepIdx >= idx;
                          const isCurrent = stepIdx === idx;

                          return (
                            <div
                              key={step.key}
                              className={`stepper-node ${isDone ? "is-done" : ""} ${isCurrent ? "is-current" : ""}`}
                            >
                              <div className="stepper-icon-circle">
                                {isDone ? (
                                  <Check size={12} strokeWidth={3} />
                                ) : (
                                  <span>{idx + 1}</span>
                                )}
                              </div>
                              <span className="stepper-label">{step.label}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="order-cancelled-notice">
                      <XCircle size={20} />
                      <div>
                        <strong>{language === "vi" ? "Đơn hàng đã được huỷ" : "Order Cancelled"}</strong>
                        {order.cancelReason && (
                          <p>{language === "vi" ? "Lý do:" : "Reason:"} {order.cancelReason}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Order Items Preview */}
                  <div className="order-items-preview">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="preview-item-row">
                        <span
                          className="item-liquid-dot"
                          style={{
                            background: item.liquidColor || "#EE9B00",
                          }}
                        />
                        <div className="preview-item-info">
                          <strong>
                            {item.recipeName || item.productName}
                          </strong>
                          <small>
                            {item.bottleCount} {t.common.bottle} · {item.quantity} {t.common.pack}
                            {item.ingredientNames?.length
                              ? ` · +${item.ingredientNames.join(", ")}`
                              : ""}
                          </small>
                        </div>
                        <span className="preview-item-price">
                          {formatPrice(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Shipping & Delivery Preview */}
                  <div className="order-shipping-summary">
                    <div className="shipping-info-item">
                      <MapPin size={15} />
                      <span>
                        {language === "vi" ? "Giao đến:" : "Deliver to:"} {order.shippingAddressSnapshot.line1},{" "}
                        {order.shippingAddressSnapshot.ward},{" "}
                        {order.shippingAddressSnapshot.district}
                      </span>
                    </div>
                    <div className="shipping-info-item">
                      <Calendar size={15} />
                      <span>
                        {t.checkout.deliveryDate}:{" "}
                        <b>{formatDate(order.deliveryDate)}</b>
                      </span>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="order-card-footer">
                    <div className="order-total-preview">
                      <span>{t.common.total}:</span>
                      <strong>{formatPrice(order.totals.total)}</strong>
                    </div>

                    <div className="order-actions-group">
                      {canCancel && (
                        <button
                          type="button"
                          className="button-cancel-order"
                          onClick={() => {
                            setCancelModalOrder(order);
                            setCancelError("");
                            setCancelReason(cancelReasons[0]);
                            setCustomReason("");
                          }}
                        >
                          {language === "vi" ? "Yêu cầu huỷ đơn" : "Cancel Order"}
                        </button>
                      )}

                      <button
                        type="button"
                        className="button-view-order-detail"
                        onClick={() => setSelectedOrder(order)}
                      >
                        {language === "vi" ? "Chi tiết đơn" : "View Details"} <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Cancel Order Modal */}
      {cancelModalOrder && (
        <div
          className="admin-modal-backdrop"
          onClick={() => setCancelModalOrder(null)}
        >
          <div
            className="admin-modal-card cancel-modal-card"
            onClick={(e) => e.stopPropagation()}
            ref={orderModalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-order-modal-title"
            tabIndex={-1}
          >
            <div className="modal-header">
              <div>
                <span className="modal-eyebrow">
                  {language === "vi" ? "YÊU CẦU HUỶ ĐƠN HÀNG" : "CANCEL ORDER REQUEST"}
                </span>
                <h2 id="cancel-order-modal-title">{cancelModalOrder.orderCode}</h2>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                ref={orderModalCloseRef}
                onClick={() => setCancelModalOrder(null)}
                aria-label={t.common.close}
                disabled={cancelling}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCancelOrder} className="modal-body">
              <p className="cancel-prompt-text">
                {language === "vi"
                  ? "Bạn có chắc chắn muốn huỷ đơn hàng này không? Vui lòng chọn lý do:"
                  : "Are you sure you want to cancel this order? Please select a reason:"}
              </p>

              <div className="cancel-reasons-list">
                {cancelReasons.map((reason) => (
                  <label key={reason} className="cancel-reason-option">
                    <input
                      type="radio"
                      name="cancel_reason"
                      checked={cancelReason === reason}
                      onChange={() => setCancelReason(reason)}
                    />
                    <span>{reason}</span>
                  </label>
                ))}
              </div>

              {(cancelReason === "Khác" || cancelReason === "Other") && (
                <textarea
                  className="custom-reason-input"
                  placeholder={language === "vi" ? "Vui lòng nhập lý do huỷ cụ thể..." : "Please specify reason..."}
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  rows={3}
                  required
                />
              )}

              {cancelError && (
                <div className="auth-alert error">
                  <AlertTriangle size={16} />
                  <span>{cancelError}</span>
                </div>
              )}

              <div className="modal-actions-footer">
                <button
                  type="button"
                  className="button button-dark"
                  onClick={() => setCancelModalOrder(null)}
                  disabled={cancelling}
                >
                  {t.common.close}
                </button>
                <button
                  type="submit"
                  className="button button-danger"
                  disabled={cancelling}
                >
                  {cancelling ? t.common.loading : (language === "vi" ? "Xác nhận huỷ đơn" : "Confirm Cancel")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedOrder && (
        <div
          className="admin-modal-backdrop"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="admin-modal-card"
            onClick={(e) => e.stopPropagation()}
            ref={orderModalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-detail-modal-title"
            tabIndex={-1}
          >
            <div className="modal-header">
              <div>
                <span className="modal-eyebrow">
                  {language === "vi" ? "CHI TIẾT ĐƠN HÀNG" : "ORDER DETAILS"}
                </span>
                <h2 id="order-detail-modal-title">{selectedOrder.orderCode}</h2>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                ref={orderModalCloseRef}
                onClick={() => setSelectedOrder(null)}
                aria-label={t.common.close}
              >
                ✕
              </button>
            </div>

            <div className="modal-body">
              {/* Shipping info */}
              <div className="modal-section-grid">
                <div className="modal-info-block">
                  <h3>{language === "vi" ? "Người nhận" : "Recipient"}</h3>
                  <p>
                    <strong>{language === "vi" ? "Tên:" : "Name:"}</strong> {selectedOrder.customerName}
                  </p>
                  <p>
                    <strong>{language === "vi" ? "SĐT:" : "Phone:"}</strong> {selectedOrder.phone}
                  </p>
                  <p>
                    <strong>Email:</strong> {selectedOrder.email}
                  </p>
                </div>
                <div className="modal-info-block">
                  <h3>{language === "vi" ? "Giao hàng" : "Shipping"}</h3>
                  <p>
                    <strong>{t.checkout.address}:</strong>{" "}
                    {selectedOrder.shippingAddressSnapshot.line1},{" "}
                    {selectedOrder.shippingAddressSnapshot.ward},{" "}
                    {selectedOrder.shippingAddressSnapshot.district},{" "}
                    {selectedOrder.shippingAddressSnapshot.province}
                  </p>
                  <p>
                    <strong>{t.checkout.deliveryDate}:</strong>{" "}
                    {formatDate(selectedOrder.deliveryDate)}
                  </p>
                  {selectedOrder.shippingAddressSnapshot.note && (
                    <p className="highlight-note">
                      <strong>{t.checkout.deliveryNotes}:</strong>{" "}
                      {selectedOrder.shippingAddressSnapshot.note}
                    </p>
                  )}
                </div>
              </div>

              {/* Items */}
              <div className="modal-items-section">
                <h3>{language === "vi" ? "Công thức & Sản phẩm" : "Blends & Products"}</h3>
                <div className="modal-items-list">
                  {selectedOrder.items.map((item, index) => (
                    <div key={index} className="modal-item-row">
                      <div className="modal-item-main">
                        <span
                          className="modal-item-dot"
                          style={{
                            background: item.liquidColor || "#EE9B00",
                          }}
                        />
                        <div>
                          <h4>{item.recipeName || item.productName}</h4>
                          <div className="item-taste-levels">
                            <span>{t.common.spiceLevel}: {item.spiceLevel}/5</span>
                            <span>{language === "vi" ? "Chua" : "Sour"}: {item.sourLevel}/5</span>
                            <span>{t.common.sweetness}: {item.sweetLevel}/5</span>
                            <span>{language === "vi" ? "Đậm" : "Intensity"}: {item.intensityLevel}/5</span>
                          </div>
                          {item.ingredientNames?.length ? (
                            <p className="item-addons-text">
                              <strong>{t.customizer.selectAddons}:</strong>{" "}
                              {item.ingredientNames.join(", ")}
                            </p>
                          ) : null}
                        </div>
                      </div>
                      <div className="modal-item-pricing">
                        <span>
                          {item.bottleCount} {t.common.bottle} × {item.quantity} {t.common.pack}
                        </span>
                        <strong>
                          {formatPrice(item.unitPrice * item.quantity)}
                        </strong>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Totals breakdown */}
              <div className="modal-totals-box">
                <div className="totals-row">
                  <span>{t.cart.subtotal}:</span>
                  <b>{formatPrice(selectedOrder.totals.subtotal)}</b>
                </div>
                {selectedOrder.totals.discount > 0 && (
                  <div className="totals-row discount-row">
                    <span>{t.checkout.discountTitle}:</span>
                    <b>-{formatPrice(selectedOrder.totals.discount)}</b>
                  </div>
                )}
                <div className="totals-row">
                  <span>{t.common.shipping}:</span>
                  <b>
                    {selectedOrder.totals.shippingFee === 0
                      ? t.common.free
                      : formatPrice(selectedOrder.totals.shippingFee)}
                  </b>
                </div>
                <div className="totals-row final-total-row">
                  <span>{t.common.total.toUpperCase()}:</span>
                  <strong>{formatPrice(selectedOrder.totals.total)}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
