"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { TestimonialItem } from "@/lib/data/content-defaults";

export function Testimonials({ items, heading, intro }: { items: TestimonialItem[]; heading: string; intro: string }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % Math.max(items.length, 1)), 7000);
    return () => clearInterval(id);
  }, [paused, items.length]);

  const active = items[index] ?? items[0];
  if (!active) return null;

  return (
    <section
      className="mak-art-bg pt-20 md:py-28"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="mx-auto max-w-[1180px] px-5 md:px-8 lg:px-12">
        <div className="text-center">
          <h2 className="font-display text-2xl font-medium md:text-3xl lg:text-4xl">
            {heading}
          </h2>
          <p className="mt-4 text-sm text-ink-soft md:text-base">
            {intro}
          </p>
        </div>

        <div className="relative mt-14 min-h-[260px] lg:mt-16">
          <div className="absolute left-0 top-14 hidden w-[48%] items-center justify-center gap-8 lg:flex">
            {items.map((t, i) => {
              const activeThumb = i === index;
              const sizes = ["h-12 w-12", "h-16 w-16", "h-11 w-11", "h-20 w-20", "h-12 w-12"];
              const nudges = ["translate-y-5", "-translate-y-8", "translate-y-6", "-translate-y-2", "translate-y-9"];
              return (
                <button
                  key={t.id}
                  aria-label={`Show testimonial from ${t.name}`}
                  aria-pressed={activeThumb}
                  onClick={() => setIndex(i)}
                  className={`relative overflow-hidden rounded-full transition-all duration-300 ${sizes[i % sizes.length]} ${nudges[i % nudges.length]} ${
                    activeThumb ? "opacity-100 ring-2 ring-mauve/70 ring-offset-4 ring-offset-canvas" : "grayscale opacity-60 hover:grayscale-0 hover:opacity-100"
                  }`}
                >
                  <Image src={t.avatar} alt="" fill sizes="96px" className="object-cover" />
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.figure
              key={index}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.38 }}
              className="mx-auto grid max-w-3xl grid-cols-1 items-center gap-7 text-center lg:ml-[44%] lg:max-w-none lg:grid-cols-[180px_1fr] lg:text-left"
            >
              <div className="relative mx-auto h-44 w-44 overflow-hidden rounded-full lg:h-48 lg:w-48">
                <Image src={active.avatar} alt="" fill sizes="192px" className="object-cover" />
              </div>
              <figcaption className="relative">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-10 left-6 -translate-x-1/2 select-none font-serif text-[140px] leading-none text-mauve-soft/40 lg:-left-10 lg:-top-10 lg:translate-x-0 lg:text-[180px]"
                >
                  &ldquo;
                </span>
                <blockquote className="relative text-sm leading-relaxed text-ink-soft md:text-base">
                  {active.quote}
                </blockquote>
                <p className="relative mt-4 font-display text-1xl md:text-2xl font-medium">{active.name}</p>
                <p className="relative mt-1 text-sm text-ink-muted">{active.company}</p>
              </figcaption>
            </motion.figure>
          </AnimatePresence>

        </div>
      </div>
    </section>
  );
}
