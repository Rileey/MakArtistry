import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getDigitalCards, getShopText } from "@/lib/repositories/content";
import { CategorySection } from "@/components/shop/CategorySection";
import { CustomOrderBand } from "@/components/shop/CustomOrderBand";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { getPageHeader } from "@/lib/repositories/site-content";
import { getCategoryGroups, getPublishedCategories, getPublishedProducts, getShopTags } from "@/lib/repositories/products";
import { searchProducts, tagGroups, type ShopGroup } from "@/lib/catalog";
import { ProductCard } from "@/components/shop/ProductCard";
import { ListAnalytics } from "@/components/analytics/ListAnalytics";
import type { Product } from "@/lib/types";
import { ShopViewSwitch, type ShopView } from "@/components/shop/ShopViewSwitch";
import { PublicEditLink } from "@/components/admin/PublicEditControls";

type ShopSearchParams = { view?: string; q?: string | string[] };
const searchQuery = (q: ShopSearchParams["q"]) => (Array.isArray(q) ? q[0] : q ?? "").trim().slice(0, 100);

// Search results are not pages of their own, so they stay out of search engines.
export async function generateMetadata({ searchParams }: { searchParams: Promise<ShopSearchParams> }): Promise<Metadata> {
  const query = searchQuery((await searchParams).q);
  // A search result is a different page for every query, so it stays out of the index while
  // the shop itself points at one canonical address.
  return query
    ? { title: `Search: ${query}`, robots: { index: false, follow: true } }
    : { title: "Shop", description: "Custom boxes, cards, journals, prints and digital design, handmade in Lagos.", alternates: { canonical: "/shop" } };
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<ShopSearchParams> }) {
  const [managedHeader, categoryRows, tags, products, categories, digitalDesignCards, text, { view: requested, q }] = await Promise.all([getPageHeader("shop"), getCategoryGroups(), getShopTags(), getPublishedProducts(), getPublishedCategories(), getDigitalCards(), getShopText(), searchParams]);
  // A view is offered only once something is tagged for it, so a visitor never lands on an empty view.
  const views: Record<ShopView, ShopGroup[]> = {
    category: categoryRows,
    events: tagGroups(tags, "event", products, categories),
    collections: tagGroups(tags, "collection", products, categories),
  };
  const offered = (Object.keys(views) as ShopView[]).filter((view) => views[view].length > 0);
  const view: ShopView = offered.includes(requested as ShopView) ? (requested as ShopView) : "category";
  const sections = views[view];
  const query = searchQuery(q);
  const results = query ? searchProducts(products, query, tags) : [];
  // A card sharing the banner file has to be eager too, or the browser sees a lazy copy of the LCP image.
  const bannerImage = managedHeader?.image ?? "/images/01JWXN19NV4VB518KCBX9BJ7EM.webp";

  return (
    <div className="relative">
      {/* Hero */}
      <section className="relative h-[300px]">
        <PublicEditLink
          capability="siteContent"
          href={managedHeader?.adminEditHref ?? "/admin/site-content#page-header-shop"}
          label="Edit shop page header"
          className="absolute right-5 top-20 md:right-8"
        />
        <Image
          src={bannerImage}
          alt={managedHeader?.alt ?? ""}
          fill
          priority
          sizes="100vw"
          className="object-cover"
          style={{ objectPosition: `${managedHeader?.focalX ?? 50}% ${managedHeader?.focalY ?? 50}%` }}
        />
        <div className="absolute inset-0 bg-charcoal" style={{ opacity: (managedHeader?.overlay ?? 50) / 100 }} />
        <div className="absolute inset-0 mx-auto flex max-w-[1240px] flex-col justify-center px-5 md:px-8 lg:px-12">
          <Breadcrumb items={[{ label: "Shop" }]} light />
          <h1 className="mt-3 font-display text-4xl font-medium tracking-wide text-white md:text-5xl">
            {managedHeader?.title ?? "SHOP"}
          </h1>
          <p className="mt-2 max-w-md text-sm text-white/85">
            {managedHeader?.subtitle ?? "Browse our handcrafted collections — every piece made to order, made to be remembered."}
          </p>
        </div>
      </section>

      {/* Decorative background lines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[320px] -z-10 h-[1200px] bg-[url('/images/bg-main2.svg')] bg-top bg-no-repeat opacity-60"
      />

      {query ? <SearchResults query={query} results={results} eagerImage={bannerImage} /> : <>
      {/* Category sections */}
      {/* Its own block, closer to the rows it controls than the rows are to each other. */}
      {offered.length > 1 && (
        <div className="mx-auto max-w-[1240px] px-5 pt-16 md:px-8 lg:px-12 lg:pt-20">
          <ShopViewSwitch current={view} offered={offered} />
        </div>
      )}
      <div className={`mx-auto max-w-[1240px] space-y-24 px-5 md:px-8 lg:px-12 ${offered.length > 1 ? "pb-16 pt-12 lg:pb-20" : "py-16 lg:py-20"}`}>
        {sections.map((group) => (
          <CategorySection key={`${view}-${group.slug}`} group={group} eagerImage={bannerImage} />
        ))}
      </div>
      </>}

      <CustomOrderBand text={text} tone="dark" />

      {/* A search shows only its results, then the way to a custom order. */}
      {!query && <>
      {/* Digital Design */}
      <section id="digital-design" className="scroll-mt-24 py-20">
        <div className="mx-auto max-w-[1240px] px-5 md:px-8 lg:px-12">
          <h2 className="text-center font-display text-3xl font-medium md:text-4xl">
            {text.digitalHeading}
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-center text-sm leading-relaxed text-ink-soft">
            {text.digitalIntro}
          </p>
          <div className="mx-auto mt-12 grid max-w-4xl grid-cols-1 gap-6 sm:grid-cols-3">
            {digitalDesignCards.map((card) => (
              <div key={card.id} className="flex flex-col border border-line bg-surface">
                <div className="relative aspect-[4/3] bg-canvas-soft">
                  <Image
                    src={card.image}
                    alt={card.title}
                    fill
                    sizes="(max-width: 640px) 100vw, 300px"
                    className="object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col items-center px-5 pb-6 pt-5 text-center">
                  <h3 className="font-display text-base font-medium">{card.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{card.description}</p>
                  <Link
                    href={card.href}
                    className="mt-4 border border-ink px-5 py-2 text-xs font-medium transition-colors hover:bg-charcoal hover:text-white"
                  >
                    {text.digitalButton}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quote statement */}
      <section className="pb-24 pt-8 text-center">
        <div className="mx-auto max-w-2xl px-5">
          <span aria-hidden="true" className="font-display text-3xl text-mauve">✳</span>
          <blockquote className="mt-4 font-display text-2xl font-light leading-snug md:text-3xl">
            {text.quote}
          </blockquote>
          <p className="mt-5 text-[11px] uppercase tracking-[0.18em] text-ink-muted">
            {text.quoteAuthor}
            <br />
            {text.quoteRole}
          </p>
        </div>
      </section>
      </>}
    </div>
  );
}

function SearchResults({ query, results, eagerImage }: { query: string; results: Product[]; eagerImage: string }) {
  return (
    <section aria-labelledby="search-heading" className="mx-auto max-w-[1240px] px-5 py-16 md:px-8 lg:px-12 lg:py-20">
      <h2 id="search-heading" className="font-display text-3xl font-medium md:text-[34px]">Results for “{query}”</h2>
      <p role="status" className="mt-2 text-sm text-ink-soft">{results.length === 1 ? "1 product" : `${results.length} products`}</p>
      <form action="/shop" role="search" className="mt-6 flex max-w-lg items-center gap-3">
        <label htmlFor="shop-search" className="sr-only">Search the shop</label>
        <input id="shop-search" name="q" type="search" defaultValue={query} className="h-11 min-w-0 flex-1 border border-line bg-surface px-3 text-sm focus:border-mauve focus:outline-none" />
        <button type="submit" className="h-11 bg-mauve px-5 text-sm font-medium text-white transition-colors hover:bg-mauve-hover active:scale-[0.98]">Search</button>
        <Link href="/shop" className="text-sm text-ink-soft underline underline-offset-2 hover:text-mauve">Clear</Link>
      </form>
      {results.length > 0 ? (
        <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
          <ListAnalytics list={`Search · ${query}`} products={results} />
          {results.map((product) => <ProductCard key={product.slug} product={product} eager={product.images[0] === eagerImage} sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 280px" />)}
        </div>
      ) : (
        <div className="mt-10 max-w-lg">
          <p className="text-sm leading-relaxed text-ink-soft">Nothing in the shop matches that. Try a shorter word, browse everything, or tell us what you have in mind.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/shop" className="border border-ink px-5 py-2 text-xs font-medium transition-colors hover:bg-charcoal hover:text-white">Browse the shop</Link>
            <Link href="/custom-order" className="bg-mauve px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-mauve-hover">Request a custom order</Link>
          </div>
        </div>
      )}
    </section>
  );
}
