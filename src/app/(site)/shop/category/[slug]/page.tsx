import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { CategoryProducts } from "@/components/shop/CategoryProducts";
import { CustomOrderBand } from "@/components/shop/CustomOrderBand";
import { NeedMoreCarousel } from "@/components/shop/NeedMoreCarousel";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { getDigitalCards, getShopText } from "@/lib/repositories/content";
import { getPublishedCategories, getShopSections } from "@/lib/repositories/products";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = (await getShopSections()).find((section) => section.category.slug === slug)?.category;
  return { title: category?.name ?? "Shop", description: category?.description };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const [sections, categories, digitalCards, text] = await Promise.all([getShopSections(), getPublishedCategories(), getDigitalCards(), getShopText()]);
  const section = sections.find(({ category }) => category.slug === slug);
  if (!section) {
    // Digital Design and any category with nothing listed live on the shop page.
    if (categories.some((category) => category.slug === slug)) redirect(`/shop#${slug}`);
    notFound();
  }
  const { category, products } = section;
  const otherCategories = sections.filter((other) => other.category.slug !== slug).map((other) => ({ title: other.category.name, image: other.products[0].images[0], href: `/shop/category/${other.category.slug}` }));

  return (
    <div className="relative">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[1200px] bg-[url('/images/bg-main2.svg')] bg-top bg-no-repeat opacity-60" />
      <div className="mx-auto max-w-[1240px] px-5 py-10 md:px-8 lg:px-12 lg:pb-20">
        <Breadcrumb items={[{ label: "Shop", href: "/shop" }, { label: category.name }]} />
        <header className="mt-6 max-w-xl">
          <h1 className="font-display text-4xl font-medium">{category.name}</h1>
          {category.description && <p className="mt-3 text-sm leading-relaxed text-ink-soft">{category.description}</p>}
        </header>
        <Suspense>
          <CategoryProducts category={category} products={products} />
        </Suspense>
      </div>
      <CustomOrderBand text={text} tone="light" />
      <NeedMoreCarousel heading={text.needMoreHeading} tiles={[...otherCategories, ...digitalCards.map(({ title, image, href }) => ({ title, image, href }))]} />
    </div>
  );
}
