const DEFAULT_SITE_URL = "https://healthy.rindishop.com.vn";

function parseSiteUrl(value: string | undefined): URL {
  try {
    const parsed = new URL(value?.trim() || DEFAULT_SITE_URL);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("Unsupported site URL protocol");
    }

    if (
      process.env.NODE_ENV === "production" &&
      (parsed.protocol !== "https:" ||
        ["localhost", "127.0.0.1", "::1"].includes(parsed.hostname))
    ) {
      return new URL(DEFAULT_SITE_URL);
    }

    parsed.pathname = "/";
    parsed.search = "";
    parsed.hash = "";
    return parsed;
  } catch {
    return new URL(DEFAULT_SITE_URL);
  }
}

export const siteUrl = parseSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);

export function absoluteSiteUrl(pathname = "/"): string {
  return new URL(pathname, siteUrl).toString();
}
