import crypto from "node:crypto";
import type { CookieOptions, NextFunction, Request, Response } from "express";
import { env } from "../../config/env.js";
import type { AuthTokenPayload, UserRole } from "../../types/user.js";

export const USER_SESSION_COOKIE = "gs_session";
export const ADMIN_SESSION_COOKIE = "gs_admin_session";
const SESSION_TTL_MS = 7 * 86_400_000;

function sign(value: string) {
  return crypto
    .createHmac("sha256", env.SESSION_SECRET)
    .update(value)
    .digest("base64url");
}

function safeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return (
    leftBuffer.length === rightBuffer.length &&
    crypto.timingSafeEqual(leftBuffer, rightBuffer)
  );
}

export function generateToken(payload: {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
}): string {
  const now = Date.now();
  const fullPayload: AuthTokenPayload = {
    userId: payload.userId,
    name: payload.name,
    email: payload.email,
    role: payload.role,
    timestamp: now,
    expiresAt: now + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

export function verifyToken(token: string | null | undefined): AuthTokenPayload | null {
  if (!token || token.length > 4_096) return null;
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [encoded, signature] = parts;
    if (!encoded || !signature || !safeEqual(signature, sign(encoded))) return null;

    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as Partial<AuthTokenPayload>;
    if (
      typeof payload.userId !== "string" ||
      typeof payload.name !== "string" ||
      typeof payload.email !== "string" ||
      (payload.role !== "ADMIN" && payload.role !== "CUSTOMER") ||
      typeof payload.timestamp !== "number" ||
      typeof payload.expiresAt !== "number" ||
      payload.timestamp > Date.now() + 60_000 ||
      payload.expiresAt <= Date.now() ||
      payload.expiresAt - payload.timestamp > SESSION_TTL_MS
    ) {
      return null;
    }
    return payload as AuthTokenPayload;
  } catch {
    return null;
  }
}

function parseCookies(
  cookieHeader: string | null | undefined,
): Record<string, string> {
  if (!cookieHeader) return {};
  const cookies: Record<string, string> = {};
  for (const cookie of cookieHeader.split(";")) {
    const [name, ...rest] = cookie.trim().split("=");
    if (!name) continue;
    try {
      cookies[name] = decodeURIComponent(rest.join("="));
    } catch {
      // Ignore malformed cookies instead of failing the request.
    }
  }
  return cookies;
}

export function getSessionFromRequest(req: Request): AuthTokenPayload | null {
  const bearerMatch = req.headers.authorization?.match(/^Bearer\s+([^\s]+)$/i);
  if (bearerMatch?.[1]) {
    const payload = verifyToken(bearerMatch[1]);
    if (payload) return payload;
  }

  const cookies = parseCookies(req.headers.cookie);
  return verifyToken(
    cookies[USER_SESSION_COOKIE] || cookies[ADMIN_SESSION_COOKIE],
  );
}

export function sessionCookieOptions(): CookieOptions {
  return {
    path: "/",
    httpOnly: true,
    secure: env.IS_PRODUCTION,
    sameSite: "lax",
    maxAge: SESSION_TTL_MS,
  };
}

export function clearSessionCookies(res: Response) {
  const options = {
    path: "/",
    httpOnly: true,
    secure: env.IS_PRODUCTION,
    sameSite: "lax" as const,
  };
  res.clearCookie(USER_SESSION_COOKIE, options);
  res.clearCookie(ADMIN_SESSION_COOKIE, options);
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthTokenPayload;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const session = getSessionFromRequest(req);
  if (!session) {
    res.status(401).json({
      ok: false,
      error: { message: "Vui lòng đăng nhập để tiếp tục.", code: "UNAUTHENTICATED" },
    });
    return;
  }
  req.user = session;
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const session = getSessionFromRequest(req);
  if (!session) {
    res.status(401).json({
      ok: false,
      error: { message: "Yêu cầu đăng nhập quản trị viên.", code: "UNAUTHENTICATED" },
    });
    return;
  }
  if (session.role !== "ADMIN") {
    res.status(403).json({
      ok: false,
      error: { message: "Bạn không có quyền quản trị viên.", code: "FORBIDDEN" },
    });
    return;
  }
  req.user = session;
  next();
}
