import type { Product, ShopCategory } from "@/lib/types";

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

export function matchesCategoryTab(product: Product, tab: string) {
  if (tab === "All") return true;
  const subtitle = product.subtitle.toLowerCase();
  const name = tab.toLowerCase();
  return subtitle.includes(name.replace(/s$/, "")) || name.includes(subtitle);
}

export const CATEGORY_PAGE_SIZE = 12;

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
