import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { products, formatNaira } from "@/lib/data/products";
import { getCategoryGroups, getPublishedProduct } from "@/lib/repositories/products";
import { getDigitalIllustrationText, getDigitalProductText } from "@/lib/repositories/content";
import { getProductReviews } from "@/lib/repositories/reviews";
import { IllustrationCustomizer } from "@/components/illustration/IllustrationCustomizer";
import { Gallery } from "@/components/product/Gallery";
import { ProductImagesProvider } from "@/components/product/ProductImages";
import { Configurator } from "@/components/product/Configurator";
import { DigitalProductPanel } from "@/components/product/DigitalProductPanel";
import { DetailsTabs } from "@/components/product/DetailsTabs";
import { RelatedProducts } from "@/components/product/RelatedProducts";
import { VariantSwitcher } from "@/components/product/VariantSwitcher";
import { ProductAnalytics } from "@/components/analytics/ProductAnalytics";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { PublicEditLink } from "@/components/admin/PublicEditControls";
import { isProductAvailable } from "@/lib/inventory";

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getPublishedProduct(slug);
  return { title: product?.title ?? "Product", description: product?.subtitle || undefined };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getPublishedProduct(slug);
  if (!product) notFound();

  if (product.layout === "illustration") {
    const text = await getDigitalIllustrationText();
    return (
      <div className="relative">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[900px] bg-[url('/images/bg-product.svg')] bg-top bg-no-repeat opacity-60" />
        <div className="mx-auto max-w-[1240px] px-5 py-10 md:px-8 lg:px-12">
          <Breadcrumb items={[{ label: "Shop", href: "/shop" }, { label: text.heading, href: "/shop/digital-illustration" }, { label: product.title }]} />
          <header className="mt-6 max-w-xl">
            <h1 className="font-display text-4xl font-medium">{product.title}</h1>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">{product.description}</p>
          </header>
          <ProductAnalytics slug={product.slug} title={product.title} category={product.category} price={product.price ?? null} available={isProductAvailable(product)} />
          <IllustrationCustomizer product={product} text={text} />
        </div>
      </div>
    );
  }

  const [reviews, panelText, illustrationText, categoryGroups] = await Promise.all([getProductReviews(slug), getDigitalProductText(), getDigitalIllustrationText(), getCategoryGroups()]);
  // A category with nothing listed, like Digital Design, has no page of its own; its products sit in a section of the shop page.
  const categoryHref = categoryGroups.some((group) => group.slug === product.categorySlug) ? `/shop/category/${product.categorySlug}` : `/shop#${product.categorySlug}`;

  const isWizard = product.layout === "wizard";
  const isPanel = product.layout === "options-panel";

  return (
    <div className="relative">
      <PublicEditLink
        capability={product.adminEditHref?.includes("/new") ? "productsCreate" : "productsUpdate"}
        href={product.adminEditHref ?? "/admin/products"}
        label={`Edit ${product.title}`}
        className="fixed right-5 top-24 md:right-8"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[900px] bg-[url('/images/bg-product.svg')] bg-top bg-no-repeat opacity-50"
      />
      <ProductAnalytics slug={product.slug} title={product.title} category={product.category} price={product.price ?? null} available={isProductAvailable(product)} />
      <div className="mx-auto max-w-[1240px] px-5 py-10 md:px-8 lg:px-12">
        <Breadcrumb
          items={[
            { label: "Shop", href: "/shop" },
            { label: product.category, href: categoryHref },
            { label: product.title },
          ]}
        />

        {(isPanel || isWizard) && (
          <header className="mt-6 max-w-2xl">
            <h1 className="font-display text-4xl font-medium">{product.title}</h1>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">{product.description}</p>
            <VariantSwitcher product={product} />
          </header>
        )}

        <ProductImagesProvider>
        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[47%_1fr] lg:gap-16">
          <Gallery images={product.images} title={product.title} contain={isWizard} />

          <div>
            {!isPanel && !isWizard && (
              <header className="mb-6">
                <h1 className="font-display text-4xl font-medium">{product.title}</h1>
                <p className="mt-3 text-sm leading-relaxed text-ink-soft">{product.description}</p>
                {product.price != null && (
                  <p className="mt-4 font-display text-2xl font-medium">
                    {formatNaira(product.price)}
                  </p>
                )}
                <VariantSwitcher product={product} />
                <hr className="mt-6 border-line" />
              </header>
            )}
            {isWizard ? <DigitalProductPanel product={product} text={{ ...illustrationText, ...panelText }} /> : <Configurator product={product} />}
          </div>
        </div>
        </ProductImagesProvider>

        {!isWizard && <DetailsTabs product={product} reviews={reviews} />}
        <RelatedProducts slugs={product.related} />
      </div>
    </div>
  );
}
