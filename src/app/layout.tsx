import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "@/components/cart/CartContext";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://makartistry.shop";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Mak Artistry — Everyday Art",
    template: "%s | Mak Artistry",
  },
  description:
    "Crafting memories, telling stories through everyday art. Custom boxes, cards, journals and digital design from Lagos, Nigeria.",
  openGraph: {
    siteName: "Mak Artistry",
    type: "website",
    locale: "en_US",
  },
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
