import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@fontsource/be-vietnam-pro/800.css";
import "@fontsource/be-vietnam-pro/900.css";
import "@fontsource/be-vietnam-pro/600-italic.css";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CartNotifications } from "@/components/cart/CartNotifications";

const baseMetadata: Metadata = {
  title: {
    default: "GINGER SPARK — Ginger shot pha theo gu",
    template: "%s | GINGER SPARK",
  },
  description:
    "Ginger shot ép tươi, chỉnh vị, cá nhân hóa tên trên nhãn và giao theo lịch tại Việt Nam.",
  applicationName: "GINGER SPARK",
  keywords: [
    "ginger shot",
    "nước gừng",
    "ginger shot Việt Nam",
    "đồ uống ép lạnh",
  ],
  openGraph: {
    type: "website",
    locale: "vi_VN",
    siteName: "GINGER SPARK",
    title: "GINGER SPARK — Một shot nhỏ. Một cú bật lớn.",
    description:
      "Tự pha ginger shot theo gu, đặt tên lên nhãn và chọn lịch giao.",
    images: [
      {
        url: "/og.png",
        width: 1672,
        height: 941,
        alt: "GINGER SPARK — Một shot nhỏ. Một cú bật năng lượng lớn.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "GINGER SPARK",
    description: "Ginger shot ép tươi, pha theo gu của bạn.",
    images: ["/og.png"],
  },
  icons: {
    icon: "/favicon.png",
    shortcut: "/favicon.png",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host =
    requestHeaders.get("x-forwarded-host") ??
    requestHeaders.get("host") ??
    "localhost:3000";
  const forwardedProtocol = requestHeaders.get("x-forwarded-proto");
  const protocol =
    forwardedProtocol === "http" || forwardedProtocol === "https"
      ? forwardedProtocol
      : host.startsWith("localhost")
        ? "http"
        : "https";
  let metadataBase: URL;
  try {
    metadataBase = new URL(`${protocol}://${host}`);
  } catch {
    metadataBase = new URL("http://localhost:3000");
  }
  return { ...baseMetadata, metadataBase };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FFF7E8",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body>
        <a className="skip-link" href="#main-content">
          Bỏ qua điều hướng
        </a>
        <Header />
        <div id="main-content">{children}</div>
        <Footer />
        <CartNotifications />
      </body>
    </html>
  );
}
