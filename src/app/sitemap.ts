import type { MetadataRoute } from "next";
import { getPublishedProducts, getShopSections } from "@/lib/repositories/products";
import { getPublicBlogCards } from "@/lib/repositories/blog";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://makartistry.shop";

const STATIC_ROUTES = [
  "",
  "/shop",
 "/shop/digital-illustration",  "/custom-order",
  "/get-inspired",
  "/our-story",
  "/blog",
  "/faq",
  "/contact",
  "/login",
  "/register",
  "/privacy-policy",
  "/shipping-policy",
  "/terms-of-service",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, sections, posts] = await Promise.all([getPublishedProducts(), getShopSections(), getPublicBlogCards()]);
  const lastModified = new Date();
  return [
    ...STATIC_ROUTES.map((route) => ({
      url: `${SITE_URL}${route}`,
      lastModified,
      priority: route === "" ? 1 : 0.7,
    })),
    ...sections.map(({ category }) => ({
      url: `${SITE_URL}/shop/category/${category.slug}`,
      lastModified,
      priority: 0.8,
    })),
    ...products.map((product) => ({
      url: `${SITE_URL}/shop/${product.slug}`,
      lastModified,
      priority: 0.8,
    })),
    ...posts.filter((post) => post.id !== "the-idea-of-handmade").map((post) => ({
      url: `${SITE_URL}/blog/${post.id}`,
      lastModified,
      priority: 0.6,
    })),
  ];
}
