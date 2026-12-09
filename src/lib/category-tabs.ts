/**
 * The tab that clears a category's filter. It was briefly called "Shop All", so that spelling is
 * still recognised and folded into this one rather than left to sit beside it as a second
 * do-nothing tab.
 */
export const SHOP_ALL = "All";

const RESERVED = new Set([SHOP_ALL.toLocaleLowerCase(), "shop all"]);

export const isShopAllTab = (tab: string) => RESERVED.has(tab.trim().toLocaleLowerCase());

export function normalizeCategoryTabs(values: Iterable<string>) {
  const tabs = [SHOP_ALL];
  const seen = new Set(RESERVED);

  for (const value of values) {
    const tab = value.trim().replace(/\s+/g, " ");
    const key = tab.toLocaleLowerCase();
    if (!tab || seen.has(key)) continue;
    seen.add(key);
    tabs.push(tab);
  }

  return tabs;
}
