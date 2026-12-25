import crypto from "node:crypto";
import { env } from "../../config/env.js";
import { generateToken, verifyToken } from "./session.js";

const ADMIN_USERNAME = env.ADMIN_USERNAME ?? "";
const ADMIN_PASSWORD = env.ADMIN_PASSWORD ?? "";
export const ADMIN_EMAIL = env.ADMIN_EMAIL ?? "";

function constantTimeStringEqual(left: string, right: string) {
  const leftHash = crypto.createHash("sha256").update(left).digest();
  const rightHash = crypto.createHash("sha256").update(right).digest();
  return crypto.timingSafeEqual(leftHash, rightHash);
}

export function isAdminAuthConfigured() {
  return Boolean(ADMIN_USERNAME && ADMIN_PASSWORD && ADMIN_EMAIL);
}

export function verifyAdminCredentials(user: string, pass: string): boolean {
  if (!isAdminAuthConfigured() || typeof user !== "string" || typeof pass !== "string") {
    return false;
  }
  const normalizedUser = user.trim().toLowerCase();
  const configuredUsernameMatches = constantTimeStringEqual(
    normalizedUser,
    ADMIN_USERNAME.toLowerCase(),
  );
  const configuredEmailMatches = constantTimeStringEqual(
    normalizedUser,
    ADMIN_EMAIL.toLowerCase(),
  );
  const usernameMatches = configuredUsernameMatches || configuredEmailMatches;
  const passwordMatches = constantTimeStringEqual(pass, ADMIN_PASSWORD);
  return usernameMatches && passwordMatches;
}

export function generateSessionToken(): string {
  if (!isAdminAuthConfigured()) {
    throw new Error("Admin authentication is not configured");
  }
  return generateToken({
    userId: `admin:${ADMIN_USERNAME.toLowerCase()}`,
    name: "Quản trị viên",
    email: ADMIN_EMAIL,
    role: "ADMIN",
  });
}

export function verifySessionToken(token: string | null | undefined): boolean {
  return verifyToken(token)?.role === "ADMIN";
}
