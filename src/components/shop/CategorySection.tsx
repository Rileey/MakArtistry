"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import useEmblaCarousel from "embla-carousel-react";
import type { ShopGroup } from "@/lib/catalog";
import { ProductCard } from "./ProductCard";
import { ListAnalytics } from "@/components/analytics/ListAnalytics";
import { CategoryTabs } from "@/components/shared/CategoryTabs";
import { SHOP_ALL } from "@/lib/category-tabs";

// One row on the shop page: a category, an event or a collection.
export function CategorySection({ group, eagerImage }: { group: ShopGroup; eagerImage?: string }) {
  const { products } = group;
  const [activeTab, setActiveTab] = useState(SHOP_ALL);
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: "start",
    containScroll: "trimSnaps",
  });

  const filtered = useMemo(() => {
    const filter = group.filters.find(({ label }) => label === activeTab);
    return filter ? products.filter(({ slug }) => filter.products.includes(slug)) : products;
  }, [activeTab, group.filters, products]);

  return (
    <section id={group.slug} className="scroll-mt-24">
      <h2 className="font-display text-3xl font-medium md:text-[34px]">
        <Link href={group.href} className="group inline-flex items-center gap-1.5 transition-colors hover:text-mauve">
          {group.name}
          <ChevronRight className="size-5 text-ink-muted transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-mauve" strokeWidth={1.5} aria-hidden="true" />
        </Link>
      </h2>

      <CategoryTabs
        categories={[SHOP_ALL, ...group.filters.map(({ label }) => label)]}
        active={activeTab}
        onChange={setActiveTab}
        ariaLabel={`${group.name} filters`}
        align="start"
        className="mt-5"
      />

      <div className="relative mt-8">
        <div className="overflow-hidden" ref={emblaRef}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.26 }}
              className="flex gap-6"
            >
              <ListAnalytics list={group.name} products={filtered} />
              {filtered.map((product) => (
                <div
                  key={product.slug}
                  className="w-[78%] flex-none sm:w-[44%] lg:w-[calc(25%-18px)]"
                >
                  <ProductCard product={product} variant={group.variant} eager={product.images[0] === eagerImage} />
                </div>
              ))}
              {filtered.length === 0 && (
                <p className="py-10 text-sm text-ink-muted">
                  No products in this collection yet — check back soon.
                </p>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
        {filtered.length > 4 && (
          <button
            aria-label="Next products"
            onClick={() => emblaApi?.scrollNext()}
            className="absolute -right-3 top-1/2 hidden -translate-y-1/2 rounded-full border border-line bg-surface p-2 transition-colors hover:border-mauve hover:text-mauve lg:block"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
          </button>
        )}
      </div>
    </section>
  );
}
