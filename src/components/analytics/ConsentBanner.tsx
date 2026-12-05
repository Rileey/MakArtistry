"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { onAskAgain, readConsent, writeConsent } from "@/lib/analytics/consent";

// Asks once, plainly, and gets out of the way. It is a parallel panel rather than a modal: it does
// not block the shop, so there is no scrim and nothing is dimmed behind it. It arrives from the
// bottom edge and leaves the same way, which is the path a thing that lives at the bottom should
// take. The material is the shop's floating-surface glass, which already turns solid for anyone who
// has asked for less transparency or more contrast.

export function ConsentBanner() {
  const [asking, setAsking] = useState(false);
  const still = useReducedMotion();

  // Mounted-only, because the answer lives in this browser and the server cannot know it. The
  // short wait keeps the banner off the first paint, so the shop is what a visitor sees first.
  useEffect(() => {
    const stop = onAskAgain(() => setAsking(true));
    if (readConsent() !== "unknown") return stop;
    const timer = setTimeout(() => setAsking(true), 900);
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, []);

  const answer = (granted: boolean) => {
    writeConsent(granted ? "granted" : "denied");
    setAsking(false);
  };

  return (
    <AnimatePresence>
      {asking ? (
        <motion.aside
          role="region"
          aria-label="Analytics cookies"
          // Reduced motion gets the same arrival as a cross-fade, with no travel and no scaling.
          initial={still ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={still ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.98 }}
          transition={still ? { duration: 0.2 } : { type: "spring", bounce: 0, duration: 0.4 }}
          className="mak-modal fixed inset-x-3 bottom-3 z-[90] rounded-2xl p-4 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:max-w-sm sm:p-5"
        >
          <h2 className="font-display text-[0.9375rem] leading-snug font-medium tracking-[-0.01em] text-ink">
            Help us make the shop better?
          </h2>
          <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-ink-soft">
            We would like to count which pages and products people look at. No name, no address, and
            nothing shared with anyone who would sell to you.{" "}
            <Link href="/privacy-policy" className="underline decoration-mauve/40 underline-offset-2 hover:text-mauve">
              How we handle it
            </Link>
          </p>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => answer(true)}
              className="press flex-1 rounded-full bg-mauve px-4 py-2.5 text-[0.8125rem] font-medium text-white transition-colors hover:bg-mauve-hover"
            >
              Yes, that is fine
            </button>
            <button
              type="button"
              onClick={() => answer(false)}
              className="press flex-1 rounded-full border border-line-strong px-4 py-2.5 text-[0.8125rem] font-medium text-ink-soft transition-colors hover:bg-canvas-soft"
            >
              No thanks
            </button>
          </div>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}
