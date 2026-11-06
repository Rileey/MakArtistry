import { getProductPageText } from "@/lib/repositories/content";
import { getPublishedProducts } from "@/lib/repositories/products";
import { ProductCard } from "@/components/shop/ProductCard";
import type { ProductCardVariant } from "@/lib/types";

export async function RelatedProducts({ slugs }: { slugs: string[] }) {
  const [products, text] = await Promise.all([getPublishedProducts(), getProductPageText()]);
  const related = slugs.map((slug) => products.find((product) => product.slug === slug)).filter((p) => p !== undefined);
  if (related.length === 0) return null;

  return (
    <section className="mt-20">
      <h2 className="text-center font-display text-3xl font-medium">{text.relatedHeading}</h2>
      <div className="mt-10 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
        {related.map((p) => (
          <ProductCard key={p.slug} product={p} variant={text.relatedLayout as ProductCardVariant} />
        ))}
      </div>
    </section>
  );
}
