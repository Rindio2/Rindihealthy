import type { Metadata, Viewport } from "next";
import "@fontsource/be-vietnam-pro/vietnamese-400.css";
import "@fontsource/be-vietnam-pro/latin-400.css";
import "@fontsource/be-vietnam-pro/vietnamese-500.css";
import "@fontsource/be-vietnam-pro/latin-500.css";
import "@fontsource/be-vietnam-pro/vietnamese-600.css";
import "@fontsource/be-vietnam-pro/latin-600.css";
import "@fontsource/be-vietnam-pro/vietnamese-700.css";
import "@fontsource/be-vietnam-pro/latin-700.css";
import "@fontsource/be-vietnam-pro/vietnamese-800.css";
import "@fontsource/be-vietnam-pro/latin-800.css";
import "@fontsource/be-vietnam-pro/vietnamese-900.css";
import "@fontsource/be-vietnam-pro/latin-900.css";
import "@fontsource/be-vietnam-pro/vietnamese-600-italic.css";
import "@fontsource/be-vietnam-pro/latin-600-italic.css";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CartNotifications } from "@/components/cart/CartNotifications";
import { ZaloFloatingButton } from "@/components/layout/ZaloFloatingButton";
import { siteUrl } from "@/lib/config/site";

const baseMetadata: Metadata = {
  metadataBase: siteUrl,
  title: {
    default: "GINGER SPARK by Rindi Healthy — Ginger shot pha theo gu",
    template: "%s | GINGER SPARK by Rindi Healthy",
  },
  description:
    "Ginger shot ép tươi, chỉnh vị, cá nhân hóa tên trên nhãn và chọn ngày giao tại Việt Nam.",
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
    url: "/",
    title: "GINGER SPARK — Một shot nhỏ. Một cú bật lớn.",
    description:
      "Tự pha ginger shot theo gu, đặt tên lên nhãn và chọn ngày giao một lần.",
    images: [
      {
        url: "/og.jpg",
        width: 1200,
        height: 630,
        alt: "GINGER SPARK — Một shot nhỏ. Một cú bật năng lượng lớn.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "GINGER SPARK",
    description: "Ginger shot ép tươi, pha theo gu của bạn.",
    images: ["/og.jpg"],
  },
  icons: {
    icon: "/favicon-optimized.png",
    shortcut: "/favicon-optimized.png",
    apple: "/favicon-optimized.png",
  },
};

export const metadata = baseMetadata;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#15803D",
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
        <div id="main-content" tabIndex={-1}>{children}</div>
        <Footer />
        <CartNotifications />
        <ZaloFloatingButton />
      </body>
    </html>
  );
}
