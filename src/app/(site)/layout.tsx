import { CartDrawer } from "@/components/cart/CartDrawer";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PublicEditProvider } from "@/components/admin/PublicEditControls";
import { getStaffPrincipal } from "@/lib/auth/dal";
import { getSiteDetails } from "@/lib/repositories/content";

export default async function SiteLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [principal, site] = await Promise.all([getStaffPrincipal(), getSiteDetails()]);
  const capabilities = {
    siteContent: principal?.permissions.includes("site_content.update") ?? false,
    productsCreate: principal?.permissions.includes("products.create") ?? false,
    productsUpdate: principal?.permissions.includes("products.update") ?? false,
    blogCreate: principal?.permissions.includes("blog.create") ?? false,
    blogUpdate: principal?.permissions.includes("blog.update") ?? false,
  };

  return (
    <PublicEditProvider capabilities={capabilities}>
      <Header showAdminLink={Boolean(principal)} />
      <main className="flex-1 pt-[72px]">{children}</main>
      <Footer site={site} />
      <CartDrawer />
    </PublicEditProvider>
  );
}
