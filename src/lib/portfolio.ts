import type { PortfolioEntry } from "@/lib/data/content-defaults";

export const PORTFOLIO_FIRST_LOAD = 16;
export const PORTFOLIO_LOAD_MORE = 4;
export const MASONRY_ROW = 10;

// Each tile spans enough short grid rows to fit its photo at the column width, so tiles keep their
// own shape and still read across in order.
export function masonrySpan(width: number, height: number, columnWidth: number, gap: number) {
  const tileHeight = columnWidth * (height / width);
  return Math.max(1, Math.ceil((tileHeight + gap) / (MASONRY_ROW + gap)));
}

export function projectImages(item: PortfolioEntry) {
  return [item.image, ...(item.gallery ?? []).filter((image) => image !== item.image)];
}

const CATEGORY_PAGES: Record<string, string> = {
  "Boxes & Packaging": "/shop/category/boxes-and-packaging",
  "Cards & Prints": "/shop/category/cards-and-prints",
  Journals: "/shop/category/journals",
  "Digital Design": "/shop#digital-design",
};

export function shopHrefFor(item: PortfolioEntry) {
  return item.shopHref || CATEGORY_PAGES[item.categories[0]] || "/shop";
}

export type SlidePosition = { project: number; image: number };

// The arrows walk through every photo of a project, then on to the next project, wrapping at either end.
export function stepSlide(items: PortfolioEntry[], at: SlidePosition, direction: 1 | -1): SlidePosition {
  const count = projectImages(items[at.project]).length;
  const image = at.image + direction;
  if (image >= 0 && image < count) return { project: at.project, image };
  const project = (at.project + direction + items.length) % items.length;
  return { project, image: direction === 1 ? 0 : projectImages(items[project]).length - 1 };
}
