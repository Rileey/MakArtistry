import type { Metadata, Viewport } from "next";
import "./globals.css";
import { CartProvider } from "@/components/cart/CartContext";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://makartistry.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Mak Artistry — Everyday Art",
    template: "%s | Mak Artistry",
  },
  description:
    "Crafting memories, telling stories through everyday art. Custom boxes, cards, journals and digital design from Lagos, Nigeria.",
  applicationName: "Mak Artistry",
  openGraph: {
    siteName: "Mak Artistry",
    type: "website",
    locale: "en_NG",
    url: SITE_URL,
  },
  twitter: { card: "summary_large_image", site: "@mak_artistry", creator: "@mak_artistry" },
  robots: {
    index: true,
    follow: true,
    // Without this Google crops product photos to a thumbnail in results and truncates the
    // description; a shop wants the large preview.
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fff8f0" },
    { media: "(prefers-color-scheme: dark)", color: "#222121" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col antialiased">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
