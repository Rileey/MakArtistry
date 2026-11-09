import Link from "next/link";

export type ShopView = "category" | "events" | "collections";
const LABELS: Record<ShopView, string> = { category: "Category", events: "Events", collections: "Collection" };

// Links rather than buttons, so each view has its own address and the back button returns to it.
export function ShopViewSwitch({ current, offered }: { current: ShopView; offered: ShopView[] }) {
  return (
    <nav aria-label="View the shop by" className="flex flex-wrap items-center gap-3">
      <span className="text-xs uppercase tracking-[0.14em] text-ink-soft">View by</span>
      <div className="flex rounded-full border border-line-strong p-1">
        {offered.map((view) => (
          <Link
            key={view}
            href={view === "category" ? "/shop" : `/shop?view=${view}`}
            scroll={false}
            aria-current={view === current ? "page" : undefined}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition-[color,background-color,transform] duration-150 active:scale-[0.97] ${view === current ? "bg-charcoal text-white" : "text-ink-soft hover:text-mauve"}`}
          >
            {LABELS[view]}
          </Link>
        ))}
      </div>
    </nav>
  );
}
