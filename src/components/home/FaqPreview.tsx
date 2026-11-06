"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import type { FaqItem } from "@/lib/data/content-defaults";

type FaqPreviewText = { faqHeading: string; faqIntro: string; faqPromptBefore: string; faqLinkText: string; faqPromptAfter: string };

export function FaqPreview({ items, text }: { items: FaqItem[]; text: FaqPreviewText }) {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section className="mak-art-bg py-16 md:py-20">
      <div className="mx-auto grid max-w-[1040px] grid-cols-1 gap-8 px-5 md:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12 lg:px-12">
        <div className="text-center lg:text-left">
          <h2 className="font-display text-2xl font-medium leading-tight tracking-tight md:text-3xl lg:text-4xl">
            {text.faqHeading}
          </h2>
          <p className="mt-4  text-sm leading-relaxed text-ink-soft md:text-base">
            {text.faqIntro}
            <br />
            {text.faqPromptBefore}{" "}
            <Link
          href="/contact"
          className="w-fit border-b-2 border-ink px-0 py-1 text-xs font-medium text-ink transition-all duration-300 hover:scale-95 hover:border-mauve hover:text-mauve xl:text-sm"
        >
              {text.faqLinkText}
            </Link>{" "}
            {text.faqPromptAfter}
          </p>
        </div>
        <ul className="mx-auto w-full space-y-2 lg:mx-0">
          {items.map((faq, i) => (
            <li
              key={faq.id}
              className={`rounded-lg transition-colors duration-300 ease-in-out hover:border-line hover:bg-mauve-pale/20 ${
                open === i ? "bg-[#baa8b41a] border-roseQuartz-20" : ""
              }`}
            >
              <button
                className="flex w-full items-center justify-between gap-4 rounded-lg border border-transparent bg-transparent px-4 py-4 text-left backdrop-blur-sm transition-colors duration-300 ease-in-out"
                aria-expanded={open === i}
                onClick={() => setOpen(open === i ? null : i)}
              >
                <span className="text-sm font-medium text-ink-soft md:text-base">{faq.question}</span>
                {/* + when closed, − when open: the vertical bar collapses smoothly */}
                <span className="relative h-4 w-4 shrink-0" aria-hidden="true">
                  <span className="absolute left-0 top-1/2 h-[1.5px] w-4 -translate-y-1/2 rounded-full bg-current" />
                  <span
                    className={`absolute left-1/2 top-0 h-4 w-[1.5px] -translate-x-1/2 rounded-full bg-current transition-transform duration-300 ease-in-out ${
                      open === i ? "scale-y-0" : "scale-y-100"
                    }`}
                  />
                </span>
              </button>
              <AnimatePresence initial={false}>
                {open === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{
                      height: { duration: 0.32, ease: "easeInOut" },
                      opacity: { duration: 0.25, delay: 0.08 },
                    }}
                    className="-mt-2 overflow-hidden rounded-b-lg"
                  >
                    <p className="px-4 pb-4 pt-2 text-xs leading-relaxed md:text-sm">{faq.answer}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
