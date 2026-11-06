import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Crown } from "lucide-react";
import { getDigitalCards, getShopText } from "@/lib/repositories/content";
import { CategorySection } from "@/components/shop/CategorySection";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { getPageHeader } from "@/lib/repositories/site-content";
import { getPublishedCategories, getPublishedProducts } from "@/lib/repositories/products";
import { PublicEditLink } from "@/components/admin/PublicEditControls";

export const metadata: Metadata = { title: "Shop" };

export default async function ShopPage() {
  const [managedHeader, products, shopCategories, digitalDesignCards, text] = await Promise.all([getPageHeader("shop"), getPublishedProducts(), getPublishedCategories(), getDigitalCards(), getShopText()]);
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

      {/* Category sections */}
      <div className="mx-auto max-w-[1240px] space-y-24 px-5 py-16 md:px-8 lg:px-12 lg:py-20">
        {shopCategories.map((category) => (
          <CategorySection
            key={category.slug}
            category={category}
            eagerImage={bannerImage}
            products={category.products
              .map((slug) => products.find((p) => p.slug === slug))
              .filter((p) => p !== undefined)}
          />
        ))}
      </div>

      {/* Custom Order band */}
      <section className="bg-charcoal py-20 text-center text-white">
        <div className="mx-auto max-w-xl px-5">
          <Crown className="mx-auto h-8 w-8" strokeWidth={1} />
          <h2 className="mt-4 font-display text-2xl font-medium">{text.customTitle}</h2>
          <p className="mt-3 text-sm leading-relaxed text-white/70">
            {text.customLineOne}
            <br />
            {text.customLineTwo}
          </p>
          <Link
            href="/custom-order"
            className="mt-6 inline-block bg-mauve px-6 py-2.5 text-sm font-medium transition-colors hover:bg-mauve-hover"
          >
            {text.customButton}
          </Link>
        </div>
      </section>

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
    </div>
  );
}
