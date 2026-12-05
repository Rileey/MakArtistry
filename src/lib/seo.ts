// Schema.org documents for the pages search engines care about. Each builder returns plain
// JSON-LD; <JsonLd> puts it on the page. Keeping them here means the shape of a Product or an
// Article is written once, not re-derived in every route.

import type { SiteDetails } from "@/lib/data/content-defaults";
import type { Product } from "@/lib/types";
import type { ReviewSummary } from "@/lib/reviews";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://makartistry.com").replace(/\/$/, "");

const absolute = (path: string) => (path.startsWith("http") ? path : `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`);

/** The shop itself: name, logo, where to reach it, and the accounts Google should tie together. */
export function organizationSchema(site: SiteDetails) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: "Mak Artistry",
    url: SITE_URL,
    logo: absolute("/icon.svg"),
    image: absolute("/opengraph-image"),
    description: "Custom boxes, cards, journals and digital design, handmade in Lagos, Nigeria.",
    email: site.email,
    telephone: site.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: site.footerAddress,
      addressLocality: "Lagos",
      addressCountry: "NG",
    },
    sameAs: [site.instagram, site.x, site.facebook, site.tiktok, site.pinterest].filter(Boolean),
  };
}

/** Lets Google offer a search box for the shop straight in the results page. */
export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: "Mak Artistry",
    url: SITE_URL,
    publisher: { "@id": `${SITE_URL}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/shop?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}

/** The trail shown above a result instead of a bare URL. */
export function breadcrumbSchema(trail: { name: string; href?: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((step, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: step.name,
      ...(step.href ? { item: absolute(step.href) } : {}),
    })),
  };
}

/**
 * A product with its price and stock, which is what earns the price-and-availability badge in
 * search results. A quote-only product has no price, so it is offered as a quote rather than
 * carrying a misleading zero.
 */
export function productSchema(product: Product, reviews?: ReviewSummary) {
  const url = `${SITE_URL}/shop/${product.slug}`;
  const inStock = product.isAvailable !== false && product.badge !== "out-of-stock";
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#product`,
    name: product.title,
    description: product.subtitle || product.description || undefined,
    sku: product.slug,
    url,
    image: product.images.filter((image) => image.startsWith("http")).slice(0, 6),
    category: product.category || undefined,
    brand: { "@type": "Brand", name: "Mak Artistry" },
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "NGN",
      ...(product.price === null
        ? { availability: "https://schema.org/InStock", priceSpecification: { "@type": "PriceSpecification", priceCurrency: "NGN", valueAddedTaxIncluded: true } }
        : { price: product.price, availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" }),
      seller: { "@id": `${SITE_URL}/#organization` },
    },
    ...(reviews && reviews.count > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: Number(reviews.average.toFixed(1)),
            reviewCount: reviews.count,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };
}

/** A blog post, so it can appear as an article rather than an unlabelled page. */
export function articleSchema(post: { slug: string; title: string; excerpt?: string; cover?: string | null; publishedAt?: string | Date | null; updatedAt?: string | Date | null; author?: string | null }) {
  const url = `${SITE_URL}/blog/${post.slug}`;
  const iso = (value: string | Date | null | undefined) => (value ? new Date(value).toISOString() : undefined);
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    headline: post.title,
    description: post.excerpt || undefined,
    image: post.cover ? [post.cover] : undefined,
    datePublished: iso(post.publishedAt),
    dateModified: iso(post.updatedAt) ?? iso(post.publishedAt),
    author: { "@type": post.author ? "Person" : "Organization", name: post.author || "Mak Artistry" },
    publisher: { "@id": `${SITE_URL}/#organization` },
    mainEntityOfPage: url,
  };
}
