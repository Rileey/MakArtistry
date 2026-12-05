import { Analytics } from "@/components/analytics/Analytics";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PublicEditProvider } from "@/components/admin/PublicEditControls";
import { getStaffPrincipal } from "@/lib/auth/dal";
import { getSiteDetails } from "@/lib/repositories/content";
import { getShopTags } from "@/lib/repositories/products";
import { tagHref } from "@/lib/catalog";
import { JsonLd } from "@/components/seo/JsonLd";
import { organizationSchema, websiteSchema } from "@/lib/seo";

export default async function SiteLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [principal, site, tags] = await Promise.all([getStaffPrincipal(), getSiteDetails(), getShopTags()]);
  const menuLinks = (kind: "event" | "collection") => tags.filter((tag) => tag.kind === kind).map((tag) => ({ label: tag.name, href: tagHref(tag) }));
  const capabilities = {
    siteContent: principal?.permissions.includes("site_content.update") ?? false,
    productsCreate: principal?.permissions.includes("products.create") ?? false,
    productsUpdate: principal?.permissions.includes("products.update") ?? false,
    blogCreate: principal?.permissions.includes("blog.create") ?? false,
    blogUpdate: principal?.permissions.includes("blog.update") ?? false,
  };

  return (
    <PublicEditProvider capabilities={capabilities}>
      {/* Who the shop is and how to search it, on every public page but not in the admin. */}
      <JsonLd data={[organizationSchema(site), websiteSchema()]} />
      <Header showAdminLink={Boolean(principal)} shopMenu={{ events: menuLinks("event"), collections: menuLinks("collection") }} />
      <main className="flex-1 pt-[72px]">{children}</main>
      <Footer site={site} />
      <CartDrawer />
      {/* Measurement lives here, not in the root layout, so staff browsing the admin are never
          counted as shoppers. Everything a buyer touches — shop, product, cart, checkout — is
          inside this layout. */}
      <Analytics />
    </PublicEditProvider>
  );
}
