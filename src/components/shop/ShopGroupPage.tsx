import { Suspense } from "react";
import Link from "next/link";
import { CategoryProducts } from "@/components/shop/CategoryProducts";
import { CustomOrderBand } from "@/components/shop/CustomOrderBand";
import { NeedMoreCarousel } from "@/components/shop/NeedMoreCarousel";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import type { ShopGroup } from "@/lib/catalog";
import { getDigitalCards, getShopText } from "@/lib/repositories/content";
import { getCategoryGroups } from "@/lib/repositories/products";

// The page for one category, event or collection. Need More always offers the categories and the digital design cards.
export async function ShopGroupPage({ group, kindLabel }: { group: ShopGroup; kindLabel?: string }) {
  const [categories, digitalCards, text] = await Promise.all([getCategoryGroups(), getDigitalCards(), getShopText()]);
  const tiles = [
    ...categories.filter(({ href }) => href !== group.href).map((other) => ({ title: other.name, image: other.products[0].images[0], href: other.href })),
    ...digitalCards.map(({ title, image, href }) => ({ title, image, href })),
  ];

  return (
    <div className="relative">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[1200px] bg-[url('/images/bg-main2.svg')] bg-top bg-no-repeat opacity-60" />
      <div className="mx-auto max-w-[1240px] px-5 py-10 md:px-8 lg:px-12 lg:pb-20">
        <Breadcrumb items={[{ label: "Shop", href: "/shop" }, ...(kindLabel ? [{ label: kindLabel }] : []), { label: group.name }]} />
        <header className="mt-6 max-w-xl">
          <h1 className="font-display text-4xl font-medium">{group.name}</h1>
          {group.description && <p className="mt-3 text-sm leading-relaxed text-ink-soft">{group.description}</p>}
        </header>
        {group.products.length > 0 ? (
          <Suspense>
            <CategoryProducts group={group} />
          </Suspense>
        ) : (
          <div className="mt-10 max-w-md border-t border-line pt-8">
            <p className="text-sm leading-relaxed text-ink-soft">We’re still adding pieces here. Tell us what you have in mind and we’ll make it for you.</p>
            <Link href="/custom-order" className="mt-5 inline-block bg-charcoal px-6 py-2.5 text-sm font-medium text-white transition-[background-color,transform] duration-100 hover:bg-ink active:scale-[0.97]">{text.customButton}</Link>
            <Link href="/shop" className="ml-5 text-sm text-ink-soft underline-offset-4 hover:text-mauve hover:underline">Back to the shop</Link>
          </div>
        )}
      </div>
      {group.products.length > 0 && <CustomOrderBand text={text} tone="light" />}
      <NeedMoreCarousel heading={text.needMoreHeading} tiles={tiles} />
    </div>
  );
}
