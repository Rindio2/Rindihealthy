import "./config/load-env.js";
import cors from "cors";
import express from "express";
import type { Server } from "node:http";
import { env } from "./config/env.js";
import { checkDatabaseReadiness, disconnectDatabase } from "./database/client.js";
import { HttpError, errorHandler } from "./lib/http/errors.js";
import { createRateLimiter } from "./lib/http/rate-limit.js";
import { log, logError, requestLogger } from "./lib/logger.js";
import adminRouter from "./routes/admin.js";
import authRouter from "./routes/auth.js";
import discountsRouter from "./routes/discounts.js";
import ingredientsRouter from "./routes/ingredients.js";
import ordersRouter from "./routes/orders.js";
import pricingRouter from "./routes/pricing.js";
import productsRouter from "./routes/products.js";
import reviewsRouter from "./routes/reviews.js";
import { productImageDirectory } from "./lib/uploads/product-images.js";

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", env.TRUST_PROXY);

app.use(requestLogger);
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'; base-uri 'none'");
  res.setHeader("Cross-Origin-Resource-Policy", "same-site");
  if (env.IS_PRODUCTION) {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  next();
});

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/$/, "");
      if (env.CORS_ORIGINS.includes(normalized)) return callback(null, true);
      return callback(new HttpError(403, "Origin không được phép truy cập API.", "CORS_DENIED"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Request-Id",
      "Idempotency-Key",
    ],
    maxAge: 600,
  }),
);

app.use(
  "/api/uploads/products",
  express.static(productImageDirectory, {
    dotfiles: "deny",
    fallthrough: true,
    immutable: true,
    maxAge: "1y",
    setHeaders: (res) => {
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    },
  }),
);

app.use(
  createRateLimiter({
    windowMs: 15 * 60_000,
    limit: env.NODE_ENV === "test" ? 10_000 : 300,
  }),
);
app.use(express.json({ limit: env.BODY_LIMIT, strict: true }));

app.use((req, res, next) => {
  if (
    ["POST", "PUT", "PATCH", "DELETE"].includes(req.method) &&
    !req.headers.authorization &&
    req.headers.cookie &&
    req.get("sec-fetch-site") === "cross-site"
  ) {
    res.status(403).json({
      ok: false,
      error: {
        message: "Yêu cầu bị từ chối vì lý do bảo mật (CSRF).",
        code: "CSRF_BLOCKED",
      },
    });
    return;
  }
  next();
});

app.use((req, res, next) => {
  if (/^\/api\/(auth|admin|orders)(\/|$)/.test(req.path)) {
    res.setHeader("Cache-Control", "no-store");
  }
  next();
});

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    service: "ginger-spark-backend",
    status: "healthy",
    features: {
      googleAuth: Boolean(env.GOOGLE_CLIENT_ID),
    },
    timestamp: new Date().toISOString(),
  });
});

app.get(
  "/api/ready",
  async (req, res) => {
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        checkDatabaseReadiness(),
        new Promise((_, reject) => {
          timeout = setTimeout(() => reject(new Error("readiness timeout")), 3_000);
        }),
      ]);
      res.json({ ok: true, status: "ready", timestamp: new Date().toISOString() });
    } catch (error) {
      logError("readiness_check_failed", error, { requestId: req.requestId });
      res.status(503).json({ ok: false, status: "not_ready" });
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  },
);

const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60_000,
  limit: 20,
  message: "Bạn thử đăng nhập quá nhiều lần. Vui lòng chờ rồi thử lại.",
});
const writeRateLimiter = createRateLimiter({
  windowMs: 60_000,
  limit: env.NODE_ENV === "test" ? 10_000 : 30,
  methods: ["POST", "PUT", "PATCH", "DELETE"],
});
const lookupRateLimiter = createRateLimiter({
  windowMs: 15 * 60_000,
  limit: env.NODE_ENV === "test" ? 10_000 : 25,
  methods: ["POST"],
  message: "Bạn tra cứu quá nhiều lần. Vui lòng chờ rồi thử lại.",
});

app.use("/api/auth/register", authRateLimiter);
app.use("/api/auth/login", authRateLimiter);
app.use("/api/auth/google", authRateLimiter);
app.use("/api/admin/login", authRateLimiter);
app.use("/api/orders/lookup", lookupRateLimiter);
app.use("/api/orders/:code/cancel", lookupRateLimiter);
app.use("/api/discounts/validate", lookupRateLimiter);
app.use("/api/auth", authRouter);
app.use("/api/products", productsRouter);
app.use("/api/ingredients", ingredientsRouter);
app.use("/api/pricing", pricingRouter);
app.use("/api/discounts", discountsRouter);
app.use("/api/orders", writeRateLimiter, ordersRouter);
app.use("/api/admin", adminRouter);
app.use("/api/reviews", writeRateLimiter, reviewsRouter);

app.use((_req, res) => {
  res.status(404).json({
    ok: false,
    error: { message: "Endpoint không tồn tại.", code: "NOT_FOUND" },
  });
});

app.use(errorHandler);

let server: Server | undefined;
let shuttingDown = false;

async function startServer() {
  await checkDatabaseReadiness();
  server = app.listen(env.PORT, env.HOST);
  await new Promise<void>((resolve, reject) => {
    server!.once("listening", resolve);
    server!.once("error", reject);
  });
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;
  server.requestTimeout = 30_000;
  server.maxRequestsPerSocket = 1_000;
  log("info", "server_started", {
    host: env.HOST,
    port: env.PORT,
    environment: env.NODE_ENV,
    dataStore: env.DATA_STORE,
    googleAuthEnabled: Boolean(env.GOOGLE_CLIENT_ID),
  });
  return server;
}

async function shutdown(signal: string, exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  log("info", "server_shutdown_started", { signal });

  const forceTimer = setTimeout(() => {
    log("error", "server_shutdown_timeout", { signal });
    process.exit(1);
  }, env.SHUTDOWN_TIMEOUT_MS);
  forceTimer.unref();

  if (server) {
    const closePromise = new Promise<void>((resolve) => server!.close(() => resolve()));
    server.closeIdleConnections?.();
    await closePromise;
  }
  await disconnectDatabase();
  clearTimeout(forceTimer);
  process.exit(exitCode);
}

if (env.NODE_ENV !== "test" && process.env.VERCEL !== "1") {
  void startServer().catch((error) => {
    logError("server_start_failed", error);
    process.exit(1);
  });
  process.once("SIGTERM", () => void shutdown("SIGTERM"));
  process.once("SIGINT", () => void shutdown("SIGINT"));
  process.once("uncaughtException", (error) => {
    logError("uncaught_exception", error);
    void shutdown("uncaughtException", 1);
  });
  process.once("unhandledRejection", (error) => {
    logError("unhandled_rejection", error);
    void shutdown("unhandledRejection", 1);
  });
}

export default app;
