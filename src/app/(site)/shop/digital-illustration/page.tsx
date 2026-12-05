import type { Metadata } from "next";
import { IllustrationPicker } from "@/components/illustration/IllustrationPicker";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { illustrationPriceRange } from "@/lib/illustration";
import { getDigitalIllustrationText } from "@/lib/repositories/content";
import { getPublishedProducts } from "@/lib/repositories/products";

export const metadata: Metadata = { alternates: { canonical: "/shop/digital-illustration" }, title: "Digital Illustration" };

export default async function DigitalIllustrationPage() {
  const [products, text] = await Promise.all([getPublishedProducts(), getDigitalIllustrationText()]);
  const types = products.filter(({ layout }) => layout === "illustration").map((product) => ({ slug: product.slug, title: product.title, subtitle: product.subtitle, images: product.images, ...illustrationPriceRange(product) }));
  return (
    <div className="relative">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[900px] bg-[url('/images/bg-product.svg')] bg-top bg-no-repeat opacity-60" />
      <div className="mx-auto max-w-[1240px] px-5 py-10 md:px-8 lg:px-12">
        <Breadcrumb items={[{ label: "Shop", href: "/shop" }, { label: text.heading }]} />
        <header className="mt-6 max-w-xl">
          <h1 className="font-display text-4xl font-medium">{text.heading}</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">{text.intro}</p>
        </header>
        <IllustrationPicker products={types} text={text} />
      </div>
    </div>
  );
}
