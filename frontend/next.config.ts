import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectDir = path.dirname(fileURLToPath(import.meta.url));

function getBackendUrl() {
  const configured = process.env.API_INTERNAL_URL?.trim();
  const fallback = "http://127.0.0.1:5001";

  try {
    const url = new URL(configured || fallback);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return fallback;
    }
    return url.toString().replace(/\/$/, "");
  } catch {
    return fallback;
  }
}

const backendUrl = getBackendUrl();
const isProduction = process.env.NODE_ENV === "production";
const isVercel = process.env.VERCEL === "1";
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isProduction ? "" : " 'unsafe-eval'"} https://accounts.google.com`,
  "style-src 'self' 'unsafe-inline' https://accounts.google.com",
  "img-src 'self' data: blob: https://*.googleusercontent.com",
  "font-src 'self' data:",
  "connect-src 'self' https://accounts.google.com https://oauth2.googleapis.com https://www.googleapis.com",
  "frame-src https://accounts.google.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isProduction ? ["upgrade-insecure-requests"] : []),
].join("; ");

const nextConfig: NextConfig = {
  ...(isVercel
    ? {}
    : {
        output: "standalone",
        outputFileTracingRoot: path.join(projectDir, ".."),
      }),
  poweredByHeader: false,
  // R3F 9.6/9.7 force-loses a remounted Canvas in development StrictMode.
  // Re-enable dev StrictMode after upstream pmndrs/react-three-fiber#3869 lands.
  reactStrictMode: isProduction,
  compress: true,
  images: {
    formats: ["image/avif", "image/webp"],
    unoptimized: isVercel,
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "@react-three/drei"],
  },
  async rewrites() {
    if (isVercel) return [];
    return [
      {
        source: "/api/:path*",
        destination: `${backendUrl}/api/:path*`,
      },
    ];
  },
  async headers() {
    const immutableAssetHeaders = [
      { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
    ];
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-DNS-Prefetch-Control", value: "on" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin-allow-popups",
          },
          ...(isProduction
            ? [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=31536000; includeSubDomains",
                },
              ]
            : []),
        ],
      },
      { source: "/ingredients/:path*", headers: immutableAssetHeaders },
      { source: "/products/:path*", headers: immutableAssetHeaders },
      { source: "/logo-rindi-healthy.webp", headers: immutableAssetHeaders },
      { source: "/favicon-optimized.png", headers: immutableAssetHeaders },
      { source: "/og.jpg", headers: immutableAssetHeaders },
    ];
  },
};

export default nextConfig;
