import type { RequestHandler } from "express";
import { sendError } from "./api-response.js";

type Entry = { count: number; resetAt: number };

export function createRateLimiter(options: {
  windowMs: number;
  limit: number;
  message?: string;
  maxEntries?: number;
  methods?: string[];
}): RequestHandler {
  const entries = new Map<string, Entry>();
  let requestsSinceCleanup = 0;
  const maxEntries = options.maxEntries ?? 10_000;
  const allowedMethods = options.methods
    ? new Set(options.methods.map((method) => method.toUpperCase()))
    : null;

  const pruneExpired = (now: number) => {
    for (const [storedKey, stored] of entries) {
      if (stored.resetAt <= now) entries.delete(storedKey);
    }
  };

  const cleanupInterval = setInterval(
    () => pruneExpired(Date.now()),
    Math.min(options.windowMs, 5 * 60_000),
  );
  cleanupInterval.unref();

  return (req, res, next) => {
    if (allowedMethods && !allowedMethods.has(req.method.toUpperCase())) {
      next();
      return;
    }

    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || "unknown";
    if (!entries.has(key) && entries.size >= maxEntries) {
      pruneExpired(now);
      if (entries.size >= maxEntries) {
        const oldestKey = entries.keys().next().value as string | undefined;
        if (oldestKey) entries.delete(oldestKey);
      }
    }
    const existing = entries.get(key);
    const entry = !existing || existing.resetAt <= now
      ? { count: 0, resetAt: now + options.windowMs }
      : existing;

    entry.count += 1;
    entries.delete(key);
    entries.set(key, entry);
    requestsSinceCleanup += 1;

    if (requestsSinceCleanup >= 1_000) {
      requestsSinceCleanup = 0;
      pruneExpired(now);
    }

    const remaining = Math.max(0, options.limit - entry.count);
    res.setHeader("RateLimit-Limit", String(options.limit));
    res.setHeader("RateLimit-Remaining", String(remaining));
    res.setHeader("RateLimit-Reset", String(Math.ceil(entry.resetAt / 1_000)));

    if (entry.count > options.limit) {
      res.setHeader("Retry-After", String(Math.ceil((entry.resetAt - now) / 1_000)));
      sendError(
        res,
        options.message ?? "Bạn gửi quá nhiều yêu cầu. Vui lòng thử lại sau.",
        429,
        "RATE_LIMITED",
      );
      return;
    }

    next();
  };
}
