import "server-only";
import { reportFallback } from "@/lib/database-fallback";
import { cache } from "react";
import type { Product, ProductField, PricingRule, ShopCategory, ShopTag } from "@/lib/types";
import { databaseConfigured, prisma } from "@/lib/db";
import { products as hardcodedProducts, shopCategories as hardcodedCategories } from "@/lib/data/products";
import { validateProductConfiguration } from "@/lib/product-schema";
import { compileDetails, type VariantOption } from "@/lib/product-variants";
import { categoryGroups, mergePublishedCategories } from "@/lib/catalog";
import { defaultShopTags } from "@/lib/data/shop-tags";
import { UNTRACKED_STOCK } from "@/lib/inventory";

function fromKoboFields(fields: ReturnType<typeof validateProductConfiguration>["fields"]): ProductField[] { return fields.map((field) => ({ ...field, options: field.options?.map((option) => ({ ...option, priceDelta: option.priceDelta == null ? undefined : option.priceDelta / 100 })) })) as ProductField[]; }
function fromKoboRules(rules: ReturnType<typeof validateProductConfiguration>["pricingRules"]): PricingRule[] { return rules.map((rule) => ({ ...rule, amount: rule.amount / 100 })) as PricingRule[]; }
function editableFallbackProducts() { return hardcodedProducts.map((product) => ({ ...product, adminEditHref: `/admin/products/new?source=${encodeURIComponent(product.slug)}` })); }

type DatabaseProduct = Awaited<ReturnType<typeof loadDatabaseProducts>>[number];
type DatabaseVariant = DatabaseProduct["variants"][number];
const variantInclude = { category: true, images: { orderBy: { sortOrder: "asc" } as const, include: { media: true } } };
async function loadDatabaseProducts() { return prisma.product.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }], include: { category: true, images: { orderBy: { sortOrder: "asc" }, include: { media: true } }, variants: { orderBy: { sortOrder: "asc" }, include: variantInclude } } }); }

/** Details, shipping and related slugs the buyer sees once they pick an option. */
function optionDetails(options: unknown) {
  if (!Array.isArray(options) || options.length === 0) return undefined;
  try { return compileDetails(options as VariantOption[]).byOption; } catch { return undefined; }
}

// A variant sells under its own slug, so the shop, the cart and order history treat it as a product
// of its own. The group is what the product page's variant switcher links between.
function variantGroup(product: DatabaseProduct): NonNullable<Product["variantGroup"]> {
  if (product.variants.length === 0) return [];
  const row = (slug: string, title: string, basePriceKobo: number | null, image: string | undefined, isAvailable: boolean, quantity: number) => ({ slug, title, price: basePriceKobo == null ? null : basePriceKobo / 100, image, available: isAvailable && quantity > 0 });
  return [
    row(product.slug, product.title, product.basePriceKobo, product.images[0]?.media.secureUrl, product.isAvailable, product.availableQuantity),
    ...product.variants.map((variant) => row(variant.slug, variant.title, variant.basePriceKobo, variant.images[0]?.media.secureUrl, variant.isAvailable, variant.availableQuantity)),
  ];
}

function mapProduct(product: DatabaseProduct): Product { const config = validateProductConfiguration(product.fields, product.pricingRules); const available = product.isAvailable && product.availableQuantity > 0; const group = variantGroup(product); return { adminEditHref: `/admin/products/${product.id}`, slug: product.slug, title: product.title, category: product.category.name, categorySlug: product.category.slug, subtitle: product.subtitle, description: product.description, price: product.basePriceKobo == null ? null : product.basePriceKobo / 100, images: product.images.map(({ media }) => media.secureUrl), layout: product.layout as Product["layout"], fields: fromKoboFields(config.fields), pricingRules: fromKoboRules(config.pricingRules), details: product.details as unknown as Product["details"], shippingNote: product.shippingNote, related: product.relatedSlugs as unknown as string[], badge: (!available ? "out-of-stock" : product.badge || undefined) as Product["badge"], inventoryManaged: product.availableQuantity < UNTRACKED_STOCK, isAvailable: product.isAvailable, availableQuantity: product.availableQuantity, optionDetails: optionDetails(product.options), ...(group.length ? { variantGroup: group } : {}) }; }

function mapVariant(variant: DatabaseVariant, product: DatabaseProduct): Product { const config = validateProductConfiguration(variant.fields, variant.pricingRules); const available = variant.isAvailable && variant.availableQuantity > 0; const images = variant.images.map(({ media }) => media.secureUrl); return { adminEditHref: `/admin/products/${product.id}`, slug: variant.slug, title: variant.title, category: (variant.category ?? product.category).name, categorySlug: (variant.category ?? product.category).slug, subtitle: variant.subtitle, description: variant.description, price: variant.basePriceKobo == null ? null : variant.basePriceKobo / 100, images: images.length ? images : product.images.map(({ media }) => media.secureUrl), layout: variant.layout as Product["layout"], fields: fromKoboFields(config.fields), pricingRules: fromKoboRules(config.pricingRules), details: variant.details as unknown as Product["details"], shippingNote: variant.shippingNote, related: variant.relatedSlugs as unknown as string[], badge: (!available ? "out-of-stock" : variant.badge || undefined) as Product["badge"], inventoryManaged: variant.availableQuantity < UNTRACKED_STOCK, isAvailable: variant.isAvailable, availableQuantity: variant.availableQuantity, optionDetails: optionDetails(variant.options), variantGroup: variantGroup(product) }; }

/** A product followed by its variants, each sellable in its own right. */
const expand = (product: DatabaseProduct): Product[] => [mapProduct(product), ...product.variants.map((variant) => mapVariant(variant, product))];

// Every slug in the database, whatever its status, so archived products stay hidden.
const databaseProductSlugs = cache(async () => new Set([...(await prisma.product.findMany({ select: { slug: true } })).map(({ slug }) => slug), ...(await prisma.productVariant.findMany({ select: { slug: true } })).map(({ slug }) => slug)]));

// cache() shares one load across a request, because metadata, the page and related products all ask.
export const getPublishedProducts = cache(async (): Promise<Product[]> => {
  const fallbackProducts = editableFallbackProducts();
  if (!databaseConfigured()) return fallbackProducts;
  try { const [databaseProducts, databaseSlugs] = await Promise.all([loadDatabaseProducts().then((rows) => rows.flatMap(expand)), databaseProductSlugs()]); return [...databaseProducts, ...fallbackProducts.filter(({ slug }) => !databaseSlugs.has(slug))]; } catch (error) { reportFallback("the products", error); return fallbackProducts; }
});
export async function getPublishedProduct(slug: string) { return (await getPublishedProducts()).find((product) => product.slug === slug); }
export async function getAdminProductPreview(id: string) {
  const product = await prisma.product.findUnique({ where: { id }, include: { category: true, images: { orderBy: { sortOrder: "asc" }, include: { media: true } }, variants: { orderBy: { sortOrder: "asc" }, include: variantInclude } } });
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
            select: { slug: true, variants: { orderBy: { sortOrder: "asc" }, where: { categoryId: null }, select: { slug: true } } },
          },
          variants: {
            where: { product: { status: "PUBLISHED", isListed: true } },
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
      // A variant without a category of its own is listed beside the product it belongs to.
      products: [...category.products.flatMap(({ slug, variants }) => [slug, ...variants.map((variant) => variant.slug)]), ...category.variants.map(({ slug }) => slug)],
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
      include: {
        products: { where: { status: "PUBLISHED" }, orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }], select: { slug: true } },
        variants: { where: { product: { status: "PUBLISHED" } }, orderBy: { sortOrder: "asc" }, select: { slug: true } },
      },
    });
    return rows.map((tag) => ({ kind: tag.kind === "EVENT" ? "event" : "collection", slug: tag.slug, name: tag.name, description: tag.description, products: [...tag.products.map(({ slug }) => slug), ...tag.variants.map(({ slug }) => slug)] }));
  } catch (error) {
    reportFallback("the events and collections", error);
    return defaultShopTags;
  }
});
