import { env } from "../../config/env.js";
import { HttpError } from "../http/errors.js";

interface GoogleUserInfo {
  id: string;
  email: string;
  name: string;
  picture?: string;
  emailVerified: true;
}

type GoogleTokenInfo = {
  sub?: string;
  email?: string;
  name?: string;
  picture?: string;
  email_verified?: string | boolean;
  aud?: string;
  audience?: string;
  iss?: string;
  exp?: string;
};

async function fetchGoogleJson(url: string, init?: RequestInit) {
  try {
    const response = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(7_000),
    });
    if (!response.ok) throw new HttpError(401, "Thông tin xác thực Google không hợp lệ.");
    return response.json() as Promise<Record<string, unknown>>;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(503, "Không thể kết nối dịch vụ xác thực Google.");
  }
}

function assertGoogleClientConfigured() {
  if (!env.GOOGLE_CLIENT_ID) {
    throw new HttpError(
      503,
      "Đăng nhập Google đang tạm thời không khả dụng.",
      "GOOGLE_AUTH_NOT_CONFIGURED",
    );
  }
}

function normalizeVerifiedProfile(data: GoogleTokenInfo): GoogleUserInfo {
  const verified = data.email_verified === true || data.email_verified === "true";
  if (!data.sub || !data.email || !verified) {
    throw new HttpError(401, "Tài khoản Google chưa xác minh email.");
  }
  const email = data.email.trim().toLowerCase();
  return {
    id: data.sub,
    email,
    name: data.name?.trim() || email.split("@")[0] || "Người dùng Google",
    ...(data.picture ? { picture: data.picture } : {}),
    emailVerified: true,
  };
}

async function verifyIdToken(credential: string): Promise<GoogleUserInfo> {
  assertGoogleClientConfigured();
  const data = (await fetchGoogleJson(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
  )) as GoogleTokenInfo;
  const issuerValid = data.iss === "accounts.google.com" || data.iss === "https://accounts.google.com";
  const expiresAt = Number(data.exp ?? 0) * 1_000;
  if (data.aud !== env.GOOGLE_CLIENT_ID || !issuerValid || expiresAt <= Date.now()) {
    throw new HttpError(401, "Google ID token không dành cho ứng dụng này.");
  }
  return normalizeVerifiedProfile(data);
}

async function verifyAccessToken(accessToken: string): Promise<GoogleUserInfo> {
  assertGoogleClientConfigured();
  const tokenInfo = (await fetchGoogleJson(
    `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accessToken)}`,
  )) as GoogleTokenInfo;
  if ((tokenInfo.aud ?? tokenInfo.audience) !== env.GOOGLE_CLIENT_ID) {
    throw new HttpError(401, "Google access token không dành cho ứng dụng này.");
  }
  const profile = (await fetchGoogleJson(
    "https://www.googleapis.com/oauth2/v3/userinfo",
    { headers: { Authorization: `Bearer ${accessToken}` } },
  )) as GoogleTokenInfo;
  return normalizeVerifiedProfile(profile);
}

export async function verifyGoogleAuthPayload(payload: {
  credential?: string;
  accessToken?: string;
  code?: string;
}): Promise<GoogleUserInfo> {
  if (payload.credential) return verifyIdToken(payload.credential);
  if (payload.accessToken) return verifyAccessToken(payload.accessToken);

  throw new HttpError(401, "Không thể xác thực thông tin tài khoản Google.");
}
