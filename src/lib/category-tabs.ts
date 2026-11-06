export function normalizeCategoryTabs(values: Iterable<string>) {
  const tabs = ["All"];
  const seen = new Set(["all"]);

  for (const value of values) {
    const tab = value.trim().replace(/\s+/g, " ");
    const key = tab.toLocaleLowerCase();
    if (!tab || seen.has(key)) continue;
    seen.add(key);
    tabs.push(tab);
  }

  return tabs;
}
