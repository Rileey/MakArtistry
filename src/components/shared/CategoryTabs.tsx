"use client";

// Folder-tab category switcher ported from the original faq.html tabs.
// Reused across FAQ, Shop, Blog and Get Inspired. Scrolls horizontally on
// mobile (never vertically), centred or left-aligned on desktop. The tab
// shape lives in globals.css so it is not affected by Tailwind translations.
export function CategoryTabs<T extends string>({
  categories,
  active,
  onChange,
  ariaLabel,
  align = "center",
  className = "",
}: {
  categories: readonly T[];
  active: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  align?: "center" | "start";
  className?: string;
}) {
  return (
    <div
      className={`mak-tabs-scroll flex w-full border-b border-[#2221211a] ${className}`}
    >
      <ul
        role="tablist"
        aria-label={ariaLabel}
        className={`mak-folder-tabs flex w-fit list-none whitespace-nowrap ${
          align === "center" ? "mx-auto" : "mr-auto"
        }`}
      >
        {categories.map((c) => (
          <li key={c}>
            <button
              type="button"
              role="tab"
              aria-selected={active === c}
              onClick={() => onChange(c)}
              className={`mak-folder-tab ${active === c ? "is-active" : ""}`}
            >
              <span className="mak-folder-tab-label">{c}</span>
              <span className="mak-folder-tab-slope" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
