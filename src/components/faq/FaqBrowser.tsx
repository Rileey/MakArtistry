"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Search, X } from "lucide-react";
import { CategoryTabs } from "@/components/shared/CategoryTabs";
import { FAQ_CATEGORIES, type FaqItem } from "@/lib/data/content-defaults";

export function FaqBrowser({ items, heading, intro }: { items: FaqItem[]; heading: string; intro: string }) {
  const [category, setCategory] = useState<(typeof FAQ_CATEGORIES)[number]>("General");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (f) =>
        (f.categories.includes(category) || query.trim() !== "") &&
        (q === "" || f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q))
    );
  }, [category, items, query]);

  return (
    <div className="mak-art-bg min-h-[720px] px-5 py-16 md:px-8 md:py-20">
      <div className="mx-auto max-w-7xl">
        <h1 className="text-center font-display text-3xl font-medium tracking-tight md:text-4xl">
          {heading}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-center text-sm leading-relaxed text-ink-soft md:text-base">
          {intro}
        </p>

        <div className="relative mx-auto mt-8 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" strokeWidth={1.5} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Frequently Asked Questions"
            aria-label="Search Frequently Asked Questions"
            className="w-full rounded border-0 border-b border-line bg-mauve-pale/20 py-3 pl-10 pr-9 text-xs text-ink placeholder:text-ink-muted focus:border-mauve focus:outline-none"
          />
          {query && (
            <button
              aria-label="Clear search"
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <CategoryTabs
          categories={FAQ_CATEGORIES}
          active={category}
          onChange={setCategory}
          ariaLabel="FAQ categories"
          className="mt-8"
        />

        <motion.div layout className="mt-10 columns-1 gap-4 md:columns-2">
          <AnimatePresence initial={false}>
            {filtered.map((f) => (
              <motion.article
                key={f.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="mb-4 break-inside-avoid rounded-md bg-[#baa8b41a] p-5 font-body backdrop-blur-sm"
              >
                <h2 className="font-display text-base font-medium text-mauve-deep md:text-lg">
                  {f.question}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{f.answer}</p>
              </motion.article>
            ))}
          </AnimatePresence>
        </motion.div>
        {filtered.length === 0 && (
          <p className="mt-10 text-center text-sm text-ink-muted">
            No answers match your search.{" "}
            <a href="/contact" className="text-mauve underline">Contact us</a>.
          </p>
        )}
      </div>
    </div>
  );
}
