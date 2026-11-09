import "server-only";
import { reportFallback } from "@/lib/database-fallback";
import { cache } from "react";
import type { Product, ProductField, PricingRule, ShopCategory, ShopTag } from "@/lib/types";
import { databaseConfigured, prisma } from "@/lib/db";
import { products as hardcodedProducts, shopCategories as hardcodedCategories } from "@/lib/data/products";
import { validateProductConfiguration } from "@/lib/product-schema";
import { categoryGroups, mergePublishedCategories } from "@/lib/catalog";
import { defaultShopTags } from "@/lib/data/shop-tags";
import { UNTRACKED_STOCK } from "@/lib/inventory";

function fromKoboFields(fields: ReturnType<typeof validateProductConfiguration>["fields"]): ProductField[] { return fields.map((field) => ({ ...field, options: field.options?.map((option) => ({ ...option, priceDelta: option.priceDelta == null ? undefined : option.priceDelta / 100 })) })) as ProductField[]; }
function fromKoboRules(rules: ReturnType<typeof validateProductConfiguration>["pricingRules"]): PricingRule[] { return rules.map((rule) => ({ ...rule, amount: rule.amount / 100 })) as PricingRule[]; }
function editableFallbackProducts() { return hardcodedProducts.map((product) => ({ ...product, adminEditHref: `/admin/products/new?source=${encodeURIComponent(product.slug)}` })); }

type DatabaseProduct = Awaited<ReturnType<typeof loadDatabaseProducts>>[number];
async function loadDatabaseProducts() { return prisma.product.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }], include: { category: true, images: { orderBy: { sortOrder: "asc" }, include: { media: true } } } }); }
function mapProduct(product: DatabaseProduct): Product { const config = validateProductConfiguration(product.fields, product.pricingRules); const available = product.isAvailable && product.availableQuantity > 0; return { adminEditHref: `/admin/products/${product.id}`, slug: product.slug, title: product.title, category: product.category.name, categorySlug: product.category.slug, subtitle: product.subtitle, description: product.description, price: product.basePriceKobo == null ? null : product.basePriceKobo / 100, images: product.images.map(({ media }) => media.secureUrl), layout: product.layout as Product["layout"], fields: fromKoboFields(config.fields), pricingRules: fromKoboRules(config.pricingRules), details: product.details as unknown as Product["details"], shippingNote: product.shippingNote, related: product.relatedSlugs as unknown as string[], badge: (!available ? "out-of-stock" : product.badge || undefined) as Product["badge"], inventoryManaged: product.availableQuantity < UNTRACKED_STOCK, isAvailable: product.isAvailable, availableQuantity: product.availableQuantity }; }

// Every slug in the database, whatever its status, so archived products stay hidden.
const databaseProductSlugs = cache(async () => new Set((await prisma.product.findMany({ select: { slug: true } })).map(({ slug }) => slug)));

// cache() shares one load across a request, because metadata, the page and related products all ask.
export const getPublishedProducts = cache(async (): Promise<Product[]> => {
  const fallbackProducts = editableFallbackProducts();
  if (!databaseConfigured()) return fallbackProducts;
  try { const [databaseProducts, databaseSlugs] = await Promise.all([loadDatabaseProducts().then((rows) => rows.map(mapProduct)), databaseProductSlugs()]); return [...databaseProducts, ...fallbackProducts.filter(({ slug }) => !databaseSlugs.has(slug))]; } catch (error) { reportFallback("the products", error); return fallbackProducts; }
});
export async function getPublishedProduct(slug: string) { return (await getPublishedProducts()).find((product) => product.slug === slug); }
export async function getAdminProductPreview(id: string) {
  const product = await prisma.product.findUnique({ where: { id }, include: { category: true, images: { orderBy: { sortOrder: "asc" }, include: { media: true } } } });
  return product ? mapProduct(product) : null;
}
export const getPublishedCategories = cache(async (): Promise<ShopCategory[]> => {
  if (!databaseConfigured()) return hardcodedCategories;
  try {
    const [rows, databaseSlugs] = await Promise.all([
      prisma.productCategory.findMany({
        where: { status: "ACTIVE" },
        orderBy: { sortOrder: "asc" },
        include: {
          products: {
            where: { status: "PUBLISHED", isListed: true },
            orderBy: { sortOrder: "asc" },
            select: { slug: true },
          },
        },
      }),
      databaseProductSlugs(),
    ]);
    const databaseCategories = rows.map((category) => ({
      slug: category.slug,
      name: category.name,
      description: category.description,
      tabs: category.tabs as string[],
      variant: category.variant as ShopCategory["variant"],
      products: category.products.map(({ slug }) => slug),
    }));
    return mergePublishedCategories(
      databaseCategories,
      hardcodedCategories,
      databaseSlugs,
    );
  } catch (error) {
    reportFallback("the categories", error);
    return hardcodedCategories;
  }
});

export async function getCategoryGroups() {
  const [categories, products] = await Promise.all([getPublishedCategories(), getPublishedProducts()]);
  return categoryGroups(categories, products);
}

// Active events and collections with their published products. Empty ones are kept, because the menu lists them.
export const getShopTags = cache(async (): Promise<ShopTag[]> => {
  if (!databaseConfigured()) return defaultShopTags;
  try {
    const rows = await prisma.productTag.findMany({
      where: { status: "ACTIVE" },
      orderBy: [{ kind: "asc" }, { sortOrder: "asc" }],
      include: { products: { where: { status: "PUBLISHED" }, orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }], select: { slug: true } } },
    });
    return rows.map((tag) => ({ kind: tag.kind === "EVENT" ? "event" : "collection", slug: tag.slug, name: tag.name, description: tag.description, products: tag.products.map(({ slug }) => slug) }));
  } catch (error) {
    reportFallback("the events and collections", error);
    return defaultShopTags;
  }
});
