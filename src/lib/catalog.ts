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
