import type { Product, ProductCardVariant, ShopCategory, ShopTag, ShopTagKind } from "@/lib/types";
import { isShopAllTab } from "@/lib/category-tabs";

export function mergePublishedCategories(
  databaseCategories: ShopCategory[],
  fallbackCategories: ShopCategory[],
  databaseProductSlugs: ReadonlySet<string>,
): ShopCategory[] {
  const databaseCategorySlugs = new Set(databaseCategories.map(({ slug }) => slug));
  const fallbackBySlug = new Map(fallbackCategories.map((category) => [category.slug, category]));

  const mergedDatabaseCategories = databaseCategories.map((category) => {
    const fallback = fallbackBySlug.get(category.slug);
    const fallbackProducts = fallback?.products.filter((slug) => !databaseProductSlugs.has(slug)) ?? [];

    return {
      ...category,
      description: category.description || fallback?.description,
      products: [...new Set([...category.products, ...fallbackProducts])],
    };
  });

  const remainingFallbackCategories = fallbackCategories
    .filter(({ slug }) => !databaseCategorySlugs.has(slug))
    .map((category) => ({
      ...category,
      products: category.products.filter((slug) => !databaseProductSlugs.has(slug)),
    }));

  return [...mergedDatabaseCategories, ...remainingFallbackCategories];
}

// A category with nothing listed has no section, whatever its status.
export function listedSections(categories: ShopCategory[], products: Product[]) {
  const productsBySlug = new Map(products.map((product) => [product.slug, product]));
  return categories
    .map((category) => ({ category, products: category.products.map((slug) => productsBySlug.get(slug)).filter((product) => product !== undefined) }))
    .filter((section) => section.products.length > 0);
}

// One row on the shop page and one browsing page: a category, an event or a collection.
type ShopFilter = { label: string; products: string[] };
export type ShopGroup = { slug: string; name: string; description?: string; href: string; variant: ProductCardVariant; products: Product[]; filters: ShopFilter[] };

export const TAG_KINDS: Record<ShopTagKind, { path: string; plural: string; menu: string }> = {
  event: { path: "events", plural: "Events", menu: "BY EVENTS" },
  collection: { path: "collections", plural: "Collections", menu: "BY COLLECTION" },
};
export const tagHref = (tag: Pick<ShopTag, "kind" | "slug">) => `/shop/${TAG_KINDS[tag.kind].path}/${tag.slug}`;

// Category rows keep every tab the admin set, even an empty one, as the shop always has.
export function categoryGroups(categories: ShopCategory[], products: Product[]): ShopGroup[] {
  return listedSections(categories, products).map(({ category, products: listed }) => ({
    slug: category.slug,
    name: category.name,
    description: category.description,
    href: `/shop/category/${category.slug}`,
    variant: category.variant,
    products: listed,
    filters: category.tabs.filter((tab) => !isShopAllTab(tab)).map((tab) => ({ label: tab, products: listed.filter((product) => matchesCategoryTab(product, tab)).map(({ slug }) => slug) })),
  }));
}

// Tagging is a deliberate choice, so a tagged product shows even when it is kept out of the category rows.
// Its filters are the categories it spans, in shop order.
export function tagGroup(tag: ShopTag, products: Product[], categories: ShopCategory[]): ShopGroup {
  const productsBySlug = new Map(products.map((product) => [product.slug, product]));
  const tagged = tag.products.map((slug) => productsBySlug.get(slug)).filter((product) => product !== undefined);
  const filters = categories
    .map((category) => ({ label: category.name, products: tagged.filter((product) => product.categorySlug === category.slug).map(({ slug }) => slug) }))
    .filter((filter) => filter.products.length > 0);
  return { slug: tag.slug, name: tag.name, description: tag.description, href: tagHref(tag), variant: "editorial", products: tagged, filters: filters.length > 1 ? filters : [] };
}

export function tagGroups(tags: ShopTag[], kind: ShopTagKind, products: Product[], categories: ShopCategory[]) {
  return tags.filter((tag) => tag.kind === kind).map((tag) => tagGroup(tag, products, categories)).filter((group) => group.products.length > 0);
}

const fold = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// The header search. Every word has to appear in the title, category, subtitle, description or a tag
// the product carries. Products whose title matches every word come first, otherwise shop order holds.
export function searchProducts(products: Product[], query: string, tags: Pick<ShopTag, "name" | "products">[] = []) {
  const words = fold(query).split(/[^a-z0-9]+/).filter(Boolean);
  if (words.length === 0) return [];
  const matches = products.filter((product) => {
    const tagNames = tags.filter((tag) => tag.products.includes(product.slug)).map(({ name }) => name);
    const text = fold([product.title, product.category, product.subtitle, product.description, ...tagNames].join(" "));
    return words.every((word) => text.includes(word));
  });
  const inTitle = (product: Product) => words.every((word) => fold(product.title).includes(word));
  return [...matches.filter(inTitle), ...matches.filter((product) => !inTitle(product))];
}

export function matchesCategoryTab(product: Product, tab: string) {
  if (isShopAllTab(tab)) return true;
  const subtitle = product.subtitle.toLowerCase();
  const name = tab.toLowerCase();
  return subtitle.includes(name.replace(/s$/, "")) || name.includes(subtitle);
}

const CATEGORY_PAGE_SIZE = 12;

// Anything that is not a page on the list lands on the nearest page that is.
export function paginate<T>(items: T[], requestedPage: number, pageSize = CATEGORY_PAGE_SIZE) {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Number.isInteger(requestedPage) ? Math.min(Math.max(requestedPage, 1), pageCount) : 1;
  const start = (page - 1) * pageSize;
  const pageItems = items.slice(start, start + pageSize);
  return { items: pageItems, page, pageCount, first: start + 1, last: start + pageItems.length };
}

// Short lists show every page. Long ones keep both ends and the pages around the current one.
export function pageNumbers(page: number, pageCount: number): (number | "gap")[] {
  const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index);
  if (pageCount <= 8) return range(1, pageCount);
  if (page <= 4) return [...range(1, 6), "gap", pageCount - 1, pageCount];
  if (page >= pageCount - 3) return [1, 2, "gap", ...range(pageCount - 5, pageCount)];
  return [1, "gap", ...range(page - 1, page + 1), "gap", pageCount];
}

export function selectFeaturedProducts(
  categories: ShopCategory[],
  products: Product[],
  limit = 3,
): Product[] {
  const productsBySlug = new Map(products.map((product) => [product.slug, product]));
  const selected: Product[] = [];
  const selectedSlugs = new Set<string>();

  for (const category of categories) {
    const product = category.products
      .map((slug) => productsBySlug.get(slug))
      .find((candidate) => candidate && !selectedSlugs.has(candidate.slug));

    if (product) {
      selected.push(product);
      selectedSlugs.add(product.slug);
    }
    if (selected.length === limit) return selected;
  }

  for (const product of products) {
    if (!selectedSlugs.has(product.slug)) {
      selected.push(product);
      selectedSlugs.add(product.slug);
    }
    if (selected.length === limit) break;
  }

  return selected;
}
