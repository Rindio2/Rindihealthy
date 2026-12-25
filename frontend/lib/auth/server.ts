import "server-only";

import { headers } from "next/headers";
import { getInternalApiUrl } from "@/lib/config/internal-api";

export async function hasBackendAdminSession(): Promise<boolean> {
  const cookieHeader = (await headers()).get("cookie");
  if (!cookieHeader) return false;

  try {
    const response = await fetch(`${getInternalApiUrl()}/api/admin/me`, {
      headers: {
        accept: "application/json",
        cookie: cookieHeader,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(3_000),
    });
    return response.ok;
  } catch {
    return false;
  }
}
