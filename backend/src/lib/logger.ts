import type { Request, RequestHandler } from "express";
import crypto from "node:crypto";
import { env } from "../config/env.js";

type LogLevel = "debug" | "info" | "warn" | "error";

const priorities: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

function serializeError(error: unknown) {
  if (!(error instanceof Error)) return { value: String(error) };
  return {
    name: error.name,
    message: error.message,
    ...(error.stack ? { stack: error.stack } : {}),
  };
}

export function log(
  level: LogLevel,
  message: string,
  details: Record<string, unknown> = {},
) {
  if (priorities[level] < priorities[env.LOG_LEVEL]) return;
  const payload = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...details,
  };
  const output = JSON.stringify(payload);
  if (level === "error") console.error(output);
  else if (level === "warn") console.warn(output);
  else console.log(output);
}

export function logError(
  message: string,
  error: unknown,
  details: Record<string, unknown> = {},
) {
  log("error", message, { ...details, error: serializeError(error) });
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      requestId: string;
    }
  }
}

const REQUEST_ID_PATTERN = /^[a-zA-Z0-9._-]{1,100}$/;
const QUIET_PATHS = /^\/api\/(?:health|ready|uploads\/)/;

export const requestLogger: RequestHandler = (req, res, next) => {
  const incomingId = req.get("x-request-id");
  const requestId =
    incomingId && REQUEST_ID_PATTERN.test(incomingId)
      ? incomingId
      : crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader("x-request-id", requestId);
  const startedAt = process.hrtime.bigint();

  res.once("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    const path = req.originalUrl.split("?")[0] ?? "";
    const level: LogLevel =
      res.statusCode >= 500
        ? "error"
        : res.statusCode >= 400
          ? "warn"
          : QUIET_PATHS.test(path)
            ? "debug"
            : "info";
    log(level, "http_request", {
      requestId,
      method: req.method,
      path,
      statusCode: res.statusCode,
      durationMs: Number(durationMs.toFixed(2)),
    });
  });

  next();
};

export function requestLogContext(req: Request) {
  return {
    requestId: req.requestId,
    method: req.method,
    path: req.originalUrl.split("?")[0],
  };
}
