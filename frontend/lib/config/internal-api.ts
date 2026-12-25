import "server-only";

const DEFAULT_INTERNAL_API_URL = "http://127.0.0.1:5001";

export function getInternalApiUrl(): string {
  try {
    const url = new URL(
      process.env.API_INTERNAL_URL?.trim() || DEFAULT_INTERNAL_API_URL,
    );
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return DEFAULT_INTERNAL_API_URL;
    }
    return url.toString().replace(/\/$/, "");
  } catch {
    return DEFAULT_INTERNAL_API_URL;
  }
}
