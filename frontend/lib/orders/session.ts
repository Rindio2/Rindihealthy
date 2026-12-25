import type { OrderRecord } from "@/types/order";

const ORDER_CACHE_PREFIX = "ginger-spark-order-";
const ORDER_CACHE_TTL_MS = 30 * 60 * 1_000;

type CachedOrder = {
  expiresAt: number;
  order: OrderRecord;
};

export function cleanupLegacyOrderStorage() {
  try {
    for (let index = localStorage.length - 1; index >= 0; index -= 1) {
      const key = localStorage.key(index);
      if (key?.startsWith(ORDER_CACHE_PREFIX)) localStorage.removeItem(key);
    }
    for (let index = sessionStorage.length - 1; index >= 0; index -= 1) {
      const key = sessionStorage.key(index);
      if (!key?.startsWith(ORDER_CACHE_PREFIX)) continue;
      const raw = sessionStorage.getItem(key);
      try {
        const cached = raw ? (JSON.parse(raw) as Partial<CachedOrder>) : null;
        if (
          !cached?.order ||
          typeof cached.expiresAt !== "number" ||
          cached.expiresAt <= Date.now()
        ) {
          sessionStorage.removeItem(key);
        }
      } catch {
        sessionStorage.removeItem(key);
      }
    }
  } catch {
    // Storage can be unavailable in locked-down browser contexts.
  }
}

export function cacheRecentOrder(order: OrderRecord) {
  try {
    const payload: CachedOrder = {
      expiresAt: Date.now() + ORDER_CACHE_TTL_MS,
      order,
    };
    sessionStorage.setItem(
      `${ORDER_CACHE_PREFIX}${order.orderCode}`,
      JSON.stringify(payload),
    );
    localStorage.removeItem(`${ORDER_CACHE_PREFIX}${order.orderCode}`);
  } catch {
    // Storage can be disabled; the order still exists on the server.
  }
}

export function getRecentOrder(code: string): OrderRecord | null {
  const key = `${ORDER_CACHE_PREFIX}${code}`;

  try {
    const raw = sessionStorage.getItem(key);
    if (raw) {
      const cached = JSON.parse(raw) as Partial<CachedOrder>;
      if (
        cached.order?.orderCode === code &&
        typeof cached.expiresAt === "number" &&
        cached.expiresAt > Date.now()
      ) {
        return cached.order;
      }
      sessionStorage.removeItem(key);
    }

    localStorage.removeItem(key);
    return null;
  } catch {
    try {
      sessionStorage.removeItem(key);
      localStorage.removeItem(key);
    } catch {
      // Ignore storage cleanup failures.
    }
    return null;
  }
}
