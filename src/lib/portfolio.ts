import type { PortfolioEntry } from "@/lib/data/content-defaults";

export const PORTFOLIO_FIRST_LOAD = 16;
export const PORTFOLIO_LOAD_MORE = 4;
export const MASONRY_ROW = 1;

// The grid has 1px rows and no row gap. Each tile spans its photo's height plus the gap, which it
// keeps as padding underneath, so every gap in a column is the same. Dense placement then puts each
// tile in the shortest column.
export function masonrySpan(width: number, height: number, columnWidth: number, gap: number) {
  const tileHeight = columnWidth * (height / width);
  return Math.max(1, Math.ceil(tileHeight + gap));
}

export const PORTFOLIO_MAX_PHOTOS = 4;

// The main image, then the extra photos, four at most.
export function projectImages(item: PortfolioEntry) {
  return [item.image, ...(item.gallery ?? []).filter((image) => image !== item.image)].slice(0, PORTFOLIO_MAX_PHOTOS);
}

// The contact form opens with this project attached, so the enquiry says what it is about.
export const inquiryHrefFor = (item: Pick<PortfolioEntry, "id">) => `/contact?portfolio=${encodeURIComponent(item.id)}#contact-form`;
// Opens the Get Inspired slideshow on this project.
export const projectHrefFor = (id: string) => `/get-inspired?project=${encodeURIComponent(id)}`;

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
