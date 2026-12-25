"use client";

import { Check } from "lucide-react";
import { useEffect } from "react";
import { useCartStore } from "@/stores/cart-store";

export function CartNotifications() {
  const toast = useCartStore((state) => state.toast);
  const clearToast = useCartStore((state) => state.clearToast);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(clearToast, 2600);
    return () => window.clearTimeout(timer);
  }, [toast, clearToast]);

  if (!toast) return null;
  return (
    <div className="cart-toast" role="status">
      <Check size={17} /> {toast}
    </div>
  );
}
