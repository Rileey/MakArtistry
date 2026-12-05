"use client";

import { useRef, useState, type MouseEvent, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, SlidersHorizontal } from "lucide-react";
import { pageNumbers, paginate, type ShopGroup } from "@/lib/catalog";
import { ProductCard } from "./ProductCard";
import { ListAnalytics } from "@/components/analytics/ListAnalytics";

const spring = { type: "spring", bounce: 0, duration: 0.35 } as const;
const ROW_SIZE = 4;

// A real link, so a new tab still opens the right view. A plain click only changes the address, which keeps it instant.
function ViewLink({ href, onShow, className, children, ...rest }: { href: string; onShow?: () => void; className?: string; children: ReactNode; "aria-label"?: string; "aria-current"?: "page" | "true" }) {
  function show(event: MouseEvent) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.history.pushState(null, "", href);
    onShow?.();
  }
  return <a href={href} onClick={show} className={className} {...rest}>{children}</a>;
}

const pageButtonClass = "flex size-9 items-center justify-center rounded-full text-sm transition-[color,background-color,transform] duration-100 hover:text-mauve active:scale-95";
const arrowClass = "flex size-9 items-center justify-center rounded-full border border-line-strong transition-[color,border-color,transform] duration-100 hover:border-mauve hover:text-mauve active:scale-95";

function Pagination({ page, pageCount, hrefFor, onShow }: { page: number; pageCount: number; hrefFor: (page: number) => string; onShow: () => void }) {
  return (
    <nav aria-label="Pages" className="flex items-center justify-center gap-1">
      {page > 1 ? (
        <ViewLink href={hrefFor(page - 1)} onShow={onShow} aria-label="Previous page" className={arrowClass}><ChevronLeft className="size-4" strokeWidth={1.5} /></ViewLink>
      ) : (
        <span aria-hidden="true" className="flex size-9 items-center justify-center text-line-strong"><ChevronLeft className="size-4" strokeWidth={1.5} /></span>
      )}
      <span className="px-3 text-sm text-ink-soft sm:hidden">Page {page} of {pageCount}</span>
      <span className="hidden items-center gap-1 sm:flex">
        {pageNumbers(page, pageCount).map((number, index) => number === "gap" ? (
          <span key={`gap-${index}`} aria-hidden="true" className="flex size-9 items-center justify-center text-sm text-ink-muted">…</span>
        ) : (
          <ViewLink key={number} href={hrefFor(number)} onShow={onShow} aria-label={`Page ${number}`} aria-current={number === page ? "page" : undefined} className={`${pageButtonClass} ${number === page ? "font-semibold text-ink" : "text-ink-soft"}`}>{number}</ViewLink>
        ))}
      </span>
      {page < pageCount ? (
        <ViewLink href={hrefFor(page + 1)} onShow={onShow} aria-label="Next page" className={arrowClass}><ChevronRight className="size-4" strokeWidth={1.5} /></ViewLink>
      ) : (
        <span aria-hidden="true" className="flex size-9 items-center justify-center text-line-strong"><ChevronRight className="size-4" strokeWidth={1.5} /></span>
      )}
    </nav>
  );
}

export function CategoryProducts({ group }: { group: ShopGroup }) {
  const { products } = group;
  const searchParams = useSearchParams();
  const reduceMotion = useReducedMotion();
  const grid = useRef<HTMLDivElement>(null);
  // A filter with no products would lead nowhere, so it is not offered.
  const filters = group.filters.filter((filter) => filter.products.length > 0);
  const types = filters.map(({ label }) => label);
  const active = filters.find(({ label }) => label === searchParams.get("type"));
  const type = active?.label;
  const [filterOpen, setFilterOpen] = useState(Boolean(type));
  const shown = active ? products.filter(({ slug }) => active.products.includes(slug)) : products;
  const { items, page, pageCount, first, last } = paginate(shown, Number(searchParams.get("page") ?? 1));

  function hrefFor(next: { type?: string; page?: number }) {
    const query = new URLSearchParams();
    if (next.type) query.set("type", next.type);
    if (next.page && next.page > 1) query.set("page", String(next.page));
    const search = query.toString();
    return `${group.href}${search ? `?${search}` : ""}`;
  }
  const backToTop = () => grid.current?.scrollIntoView({ behavior: reduceMotion ? "instant" : "smooth", block: "start" });

  return (
    <div>
      <h2 className="sr-only">{group.name} products</h2>
      {types.length > 0 && (
        <div className="mt-6 flex min-h-9 flex-wrap items-center gap-x-4 gap-y-2">
          <button type="button" aria-expanded={filterOpen} aria-controls="category-filter" onClick={() => setFilterOpen((open) => !open)} className="-ml-1 flex items-center gap-2 rounded-full px-1 py-1.5 text-sm transition-[color,transform] duration-100 hover:text-mauve active:scale-[0.97]">
            <SlidersHorizontal className="size-4" strokeWidth={1.5} aria-hidden="true" />
            Filter
            {type && !filterOpen && <span aria-hidden="true" className="size-1.5 rounded-full bg-mauve" />}
            <ChevronRight className={`size-4 transition-transform duration-200 ${filterOpen ? "rotate-90 sm:rotate-180" : ""}`} strokeWidth={1.5} aria-hidden="true" />
          </button>
          <AnimatePresence initial={false}>
            {filterOpen && (
              <motion.div id="category-filter" key="filter" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={reduceMotion ? { duration: 0.15 } : spring} className="flex max-w-full flex-wrap gap-2">
                {[undefined, ...types].map((option) => {
                  const active = option === type;
                  return (
                    <ViewLink key={option ?? "All"} href={hrefFor({ type: option })} aria-current={active ? "true" : undefined} className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-[color,background-color,border-color,transform] duration-100 active:scale-[0.97] ${active ? "border-mauve bg-mauve text-white" : "border-line-strong hover:border-mauve hover:text-mauve"}`}>
                      {option ?? "All"}
                    </ViewLink>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      <ListAnalytics list={`${group.name}${type ? ` · ${type}` : ""} · page ${page}`} products={items} />
      <div ref={grid} className="mt-8 scroll-mt-24">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={`${type ?? "All"}-${page}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }} className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
            {items.map((product, index) => (
              <ProductCard key={product.slug} product={product} variant={group.variant} eager={index < ROW_SIZE} sizes="(max-width: 640px) 46vw, (max-width: 1024px) 31vw, 280px" />
            ))}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-14 space-y-3">
        {pageCount > 1 && <Pagination page={page} pageCount={pageCount} hrefFor={(number) => hrefFor({ type, page: number })} onShow={backToTop} />}
        <p aria-live="polite" className="text-center text-xs text-ink-soft">
          Showing {first} to {last} of {shown.length} {shown.length === 1 ? "result" : "results"}
        </p>
      </div>
    </div>
  );
}
