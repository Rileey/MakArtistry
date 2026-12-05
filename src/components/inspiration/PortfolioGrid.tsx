"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { AnimatePresence } from "framer-motion";
import { CategoryTabs } from "@/components/shared/CategoryTabs";
import type { PortfolioEntry } from "@/lib/data/content-defaults";
import { PORTFOLIO_CATEGORIES, type PortfolioCategory } from "@/lib/data/portfolio";
import { PORTFOLIO_FIRST_LOAD, PORTFOLIO_LOAD_MORE, masonrySpan, type SlidePosition } from "@/lib/portfolio";
import { PortfolioSlideshow } from "./PortfolioSlideshow";

type Columns = { width: number; gap: number };

// Measures one column, so each tile can span the rows its photo needs.
function useColumns(layoutKey: string) {
  const grid = useRef<HTMLUListElement>(null);
  const [columns, setColumns] = useState<Columns | null>(null);
  useLayoutEffect(() => {
    const element = grid.current;
    if (!element) return;
    const measure = () => {
      const style = getComputedStyle(element);
      const count = style.gridTemplateColumns.split(" ").length;
      const gap = parseFloat(style.columnGap) || 0;
      setColumns({ width: (element.clientWidth - gap * (count - 1)) / count, gap });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [layoutKey]);
  return { grid, columns };
}

// openProject comes from a link such as /get-inspired?project=12, sent with an enquiry about that project.
export function PortfolioGrid({ items, heading, openProject }: { items: PortfolioEntry[]; heading: string; openProject?: string }) {
  const [category, setCategory] = useState<PortfolioCategory>("All");
  const [shownCount, setShownCount] = useState(PORTFOLIO_FIRST_LOAD);
  const [open, setOpen] = useState<{ at: SlidePosition; trigger: HTMLElement | null } | null>(() => {
    const index = items.findIndex(({ id }) => id === openProject);
    return index >= 0 ? { at: { project: index, image: 0 }, trigger: null } : null;
  });
  const { grid, columns } = useColumns(category);
  const sentinel = useRef<HTMLDivElement>(null);
  const visible = category === "All" ? items : items.filter((item) => item.categories.includes(category));
  const shown = visible.slice(0, shownCount);
  const hasMore = shown.length < visible.length;

  // More projects arrive once the end of the grid is near or anywhere above the bottom of the screen,
  // so a jump straight to the footer still loads them. They keep coming while that stays true.
  useEffect(() => {
    const element = sentinel.current;
    if (!element || !hasMore) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setShownCount((count) => count + PORTFOLIO_LOAD_MORE);
    }, { rootMargin: "100000px 0px 200px 0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasMore, shownCount]);

  function changeCategory(next: PortfolioCategory) {
    setCategory(next);
    setShownCount(PORTFOLIO_FIRST_LOAD);
  }

  return (
    <section className="mak-art-bg relative overflow-hidden px-4 py-16 md:px-8 md:py-20 lg:py-24">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col items-start gap-12">
        <div className="flex w-full flex-col items-center gap-8">
          <h2 className="font-display text-xl font-medium leading-none tracking-tight text-ink sm:text-2xl md:text-3xl lg:text-4xl">{heading}</h2>
          <CategoryTabs categories={PORTFOLIO_CATEGORIES} active={category} onChange={changeCategory} ariaLabel="Portfolio categories" />
        </div>

        <ul key={category} ref={grid} className="grid w-full grid-flow-row-dense auto-rows-[1px] grid-cols-2 gap-x-2 sm:gap-x-3 md:grid-cols-3 lg:grid-cols-4">
          {shown.map((item, index) => (
            <PortfolioTile
              key={item.id}
              item={item}
              span={columns ? masonrySpan(item.width, item.height, columns.width, columns.gap) : null}
              gap={columns?.gap ?? 0}
              delay={(index % PORTFOLIO_FIRST_LOAD) * 50}
              eager={index < 4}
              onOpen={(event) => setOpen({ at: { project: index, image: 0 }, trigger: event.currentTarget })}
            />
          ))}
        </ul>
        {hasMore && <div ref={sentinel} aria-hidden="true" className="h-px w-full" />}
      </div>

      <AnimatePresence>
        {open && <PortfolioSlideshow items={visible} start={open.at} trigger={open.trigger} onClose={() => setOpen(null)} />}
      </AnimatePresence>
    </section>
  );
}

// Hidden until its rows are known, then it rises into place, a little after the tile before it.
function PortfolioTile({ item, span, gap, delay, eager, onOpen }: { item: PortfolioEntry; span: number | null; gap: number; delay: number; eager: boolean; onOpen: (event: MouseEvent<HTMLButtonElement>) => void }) {
  return (
    <li
      style={{ gridRowEnd: span ? `span ${span}` : undefined, paddingBottom: gap, transitionDelay: `${delay}ms` }}
      className={`transition-[opacity,transform] duration-400 ease-out motion-reduce:transform-none ${span ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"}`}
    >
      <button
        type="button"
        onClick={onOpen}
        data-portfolio-tile
        aria-label={`View portfolio item: ${item.title}`}
        className="group block h-full w-full overflow-hidden rounded-lg bg-mauve-pale/25 text-left shadow-sm transition-all duration-300 hover:scale-[1.02] hover:shadow-lg focus-visible:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mauve active:scale-[0.98]"
      >
        <div className="relative h-full overflow-hidden">
          <Image
            src={item.image}
            alt={item.title}
            width={item.width}
            height={item.height}
            loading={eager ? "eager" : undefined}
            sizes="(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 25vw"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 group-focus-visible:scale-105"
          />
          <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-[#D9BACA]/90 via-[#D9BACA]/75 to-[#D9BACA]/25 px-3 pb-3 opacity-0 backdrop-blur-md transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 md:px-6 md:pb-6">
            <h3 className="font-display text-sm font-medium uppercase leading-tight tracking-[0.02em] text-ink sm:text-base md:text-xl">{item.title}</h3>
            {item.categories.length > 0 && <p className="mt-1.5 text-xs font-semibold text-ink-soft md:text-sm">{item.categories.join(", ")}</p>}
          </div>
        </div>
      </button>
    </li>
  );
}
