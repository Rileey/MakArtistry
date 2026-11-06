import type { Metadata } from "next";
import { getSiteDetails } from "@/lib/repositories/content";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { NotFoundContent } from "@/components/shared/NotFoundContent";

export const metadata: Metadata = { title: "Page Not Found" };

export default async function GlobalNotFound() {
  const site = await getSiteDetails();
  return (
    <>
      <Header />
      <main className="flex-1 pt-[72px]">
        <NotFoundContent />
      </main>
      <Footer site={site} />
      <CartDrawer />
    </>
  );
}
