"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { CategoryTabs } from "@/components/shared/CategoryTabs";
import type { PortfolioEntry } from "@/lib/data/content-defaults";
import { PORTFOLIO_CATEGORIES, type PortfolioCategory } from "@/lib/data/portfolio";

export function PortfolioGrid({ items }: { items: PortfolioEntry[] }) {
  const [category, setCategory] = useState<PortfolioCategory>("All");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const visibleItems = useMemo(
    () =>
      category === "All"
        ? items
        : items.filter((item) => item.categories.includes(category)),
    [category, items],
  );
  const selectedIndex = visibleItems.findIndex((item) => item.id === selectedId);
  const selectedItem = selectedIndex >= 0 ? visibleItems[selectedIndex] : null;

  useEffect(() => {
    if (!selectedItem) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedId(null);
      if (event.key === "ArrowLeft") {
        const previous = (selectedIndex - 1 + visibleItems.length) % visibleItems.length;
        setSelectedId(visibleItems[previous]?.id ?? null);
      }
      if (event.key === "ArrowRight") {
        const next = (selectedIndex + 1) % visibleItems.length;
        setSelectedId(visibleItems[next]?.id ?? null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selectedIndex, selectedItem, visibleItems]);

  function changeCategory(next: PortfolioCategory) {
    setSelectedId(null);
    setCategory(next);
  }

  function moveSelection(direction: -1 | 1) {
    if (!selectedItem) return;
    const next = (selectedIndex + direction + visibleItems.length) % visibleItems.length;
    setSelectedId(visibleItems[next]?.id ?? null);
  }

  return (
    <section className="mak-art-bg relative overflow-hidden px-4 py-16 md:px-8 md:py-20 lg:py-24">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col items-start gap-12">
        <div className="flex w-full flex-col items-center gap-8">
          <h2 className="font-display text-xl font-medium leading-none tracking-tight text-ink sm:text-2xl md:text-3xl lg:text-4xl">
            View our portfolio
          </h2>
          <CategoryTabs
            categories={PORTFOLIO_CATEGORIES}
            active={category}
            onChange={changeCategory}
            ariaLabel="Portfolio categories"
          />
        </div>

        <motion.div layout className="w-full columns-2 gap-2 sm:gap-3 md:columns-3 lg:columns-4">
          <AnimatePresence mode="popLayout" initial={false}>
            {visibleItems.map((item) => (
              <PortfolioTile key={item.id} item={item} onOpen={() => setSelectedId(item.id)} />
            ))}
          </AnimatePresence>
        </motion.div>
      </div>

      <AnimatePresence>
        {selectedItem && (
          <motion.div
            className="fixed inset-0 z-[200] flex items-center justify-center bg-charcoal/75 p-4 backdrop-blur-md md:p-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label={selectedItem.title}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setSelectedId(null);
            }}
          >
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="absolute right-4 top-4 z-10 inline-flex size-10 items-center justify-center rounded-full bg-canvas/95 text-ink shadow-lg transition hover:bg-white md:right-8 md:top-8"
              aria-label="Close portfolio preview"
            >
              <X className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => moveSelection(-1)}
              className="absolute left-3 top-1/2 z-10 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-canvas/90 text-ink shadow-lg transition hover:bg-white md:left-8"
              aria-label="Previous portfolio item"
            >
              <ChevronLeft className="size-6" />
            </button>
            <motion.figure
              key={selectedItem.id}
              initial={{ opacity: 0, y: 14, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.985 }}
              transition={{ duration: 0.22 }}
              className="flex max-h-[90vh] max-w-[min(92vw,1100px)] flex-col overflow-hidden rounded-lg bg-canvas shadow-2xl"
            >
              <div className="relative flex min-h-0 flex-1 items-center justify-center bg-charcoal/95">
                <Image
                  src={selectedItem.image}
                  alt={selectedItem.title}
                  width={selectedItem.width}
                  height={selectedItem.height}
                  sizes="92vw"
                  className="max-h-[80vh] w-auto max-w-full object-contain"
                  priority
                />
              </div>
              <figcaption className="flex items-center justify-between gap-4 px-5 py-4">
                <h3 className="font-display text-lg font-medium md:text-xl">{selectedItem.title}</h3>
                <p className="text-xs text-ink-muted">{selectedIndex + 1} / {visibleItems.length}</p>
              </figcaption>
            </motion.figure>
            <button
              type="button"
              onClick={() => moveSelection(1)}
              className="absolute right-3 top-1/2 z-10 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-canvas/90 text-ink shadow-lg transition hover:bg-white md:right-8"
              aria-label="Next portfolio item"
            >
              <ChevronRight className="size-6" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function PortfolioTile({ item, onOpen }: { item: PortfolioEntry; onOpen: () => void }) {
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.3 }}
      className="mb-2 break-inside-avoid sm:mb-3"
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={`View portfolio item: ${item.title}`}
        className="group block w-full overflow-hidden rounded-lg bg-mauve-pale/25 text-left shadow-sm transition-all duration-300 hover:scale-[1.02] hover:shadow-lg focus-visible:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mauve active:scale-[0.98]"
      >
        <div className="relative overflow-hidden">
          <Image
            src={item.image}
            alt={item.title}
            width={item.width}
            height={item.height}
            sizes="(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 25vw"
            className="h-auto w-full object-cover transition-transform duration-700 group-hover:scale-105 group-focus-visible:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-charcoal/5 via-transparent to-canvas/90 opacity-0 backdrop-blur-[1px] transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
            <h3 className="absolute inset-x-0 bottom-0 px-3 py-3 font-display text-base font-medium capitalize tracking-normal text-ink sm:px-4 sm:py-4 sm:text-lg md:px-6 md:py-6 md:text-xl">
              {item.title}
            </h3>
          </div>
        </div>
      </button>
    </motion.article>
  );
}
