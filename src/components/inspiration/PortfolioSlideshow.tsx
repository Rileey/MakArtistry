"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useState, type SyntheticEvent } from "react";
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { ModalShell } from "@/components/shared/ModalShell";
import type { PortfolioEntry } from "@/lib/data/content-defaults";
import { inquiryHrefFor, projectImages, shopHrefFor, stepSlide, type SlidePosition } from "@/lib/portfolio";

const arrowClass = "absolute top-1/2 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-full text-ink transition-[color,background-color,transform] duration-100 max-sm:bg-canvas/85 max-sm:shadow-sm hover:bg-canvas-soft hover:text-mauve active:scale-90";

export function PortfolioSlideshow({ items, start, trigger, onClose }: { items: PortfolioEntry[]; start: SlidePosition; trigger: HTMLElement | null; onClose: () => void }) {
  const titleId = useId();
  const reduceMotion = useReducedMotion();
  const [at, setAt] = useState(start);
  const [direction, setDirection] = useState<1 | -1>(1);
  const item = items[at.project];
  const images = projectImages(item);
  const canStep = items.length > 1 || images.length > 1;
  // The photo area takes each photo's own shape, so the thumbnails sit right beside it. The main
  // photo's size is known up front; the others are learned as their thumbnails load.
  const [ratios, setRatios] = useState<Record<string, number>>({});
  const current = images[at.image];
  const ratio = ratios[current] ?? (at.image === 0 && item.width && item.height ? item.width / item.height : 4 / 5);
  const learnRatio = (src: string) => ({ currentTarget }: SyntheticEvent<HTMLImageElement>) => {
    if (currentTarget.naturalWidth && currentTarget.naturalHeight) setRatios((known) => (known[src] ? known : { ...known, [src]: currentTarget.naturalWidth / currentTarget.naturalHeight }));
  };

  function step(next: 1 | -1) {
    setDirection(next);
    setAt((current) => stepSlide(items, current, next));
  }

  // A flick counts by where it was heading, not only how far the finger went.
  function swipe(_: unknown, info: PanInfo) {
    const projected = info.offset.x + info.velocity.x * 0.2;
    if (projected < -60) step(1);
    else if (projected > 60) step(-1);
  }

  const offset = reduceMotion ? 0 : 24;
  return (
    <ModalShell labelledBy={titleId} trigger={trigger} onClose={onClose} className="max-w-[min(76rem,100%)]">
      <div
        className="flex max-h-[calc(100dvh-1.5rem)] flex-col gap-3 overflow-y-auto sm:max-h-[calc(100dvh-3rem)] sm:gap-8"
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" && canStep) step(1);
          if (event.key === "ArrowLeft" && canStep) step(-1);
        }}
      >
        <div className="mak-modal relative rounded-md px-4 pb-5 pt-14 [--stage:min(46dvh,28rem)] sm:px-20 sm:py-12 sm:[--stage:clamp(16rem,calc(100dvh-21rem),40rem)]">
          <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 flex size-10 items-center justify-center rounded-full transition-[color,background-color,transform] duration-100 hover:bg-canvas-soft hover:text-mauve active:scale-90">
            <X className="size-5" strokeWidth={1.5} />
          </button>
          {canStep && (
            <>
              <button type="button" onClick={() => step(-1)} aria-label="Previous photo" className={`${arrowClass} left-1 sm:left-6`}><ChevronLeft className="size-5" strokeWidth={1.5} /></button>
              <button type="button" onClick={() => step(1)} aria-label="Next photo" className={`${arrowClass} right-1 sm:right-6`}><ChevronRight className="size-5" strokeWidth={1.5} /></button>
            </>
          )}
          <div className="flex flex-col-reverse items-center justify-center gap-3 [--gap:1.25rem] [--rail:5rem] sm:@container sm:flex-row sm:items-stretch sm:gap-[var(--gap)] lg:[--rail:6rem]">
            {images.length > 1 && (
              <div
                role="group"
                aria-label="Photos"
                style={{ "--photo-h": `min(var(--stage), calc((100cqw - var(--rail) - var(--gap)) / ${ratio.toFixed(4)}))` } as React.CSSProperties}
                className="flex max-w-full shrink-0 gap-2 overflow-x-auto sm:w-[var(--rail)] sm:max-h-[var(--photo-h)] sm:flex-col sm:gap-3 sm:self-stretch sm:overflow-y-auto sm:overflow-x-hidden"
              >
                {images.map((image, index) => (
                  <button
                    key={image}
                    type="button"
                    onClick={() => { setDirection(index > at.image ? 1 : -1); setAt({ project: at.project, image: index }); }}
                    aria-label={`Photo ${index + 1} of ${images.length}`}
                    aria-current={index === at.image ? "true" : undefined}
                    className={`relative size-14 shrink-0 overflow-hidden rounded-sm transition-[opacity,outline-color,transform] duration-150 outline-2 -outline-offset-2 active:scale-95 focus-visible:outline-mauve sm:h-auto sm:max-h-40 sm:min-h-10 sm:w-full sm:shrink sm:basis-0 sm:grow ${index === at.image ? "opacity-100 outline-ink" : "opacity-60 outline-transparent hover:opacity-100"}`}
                  >
                    <Image src={image} alt="" fill sizes="(max-width: 640px) 56px, 96px" onLoad={learnRatio(image)} className="object-cover" />
                  </button>
                ))}
              </div>
            )}
            <div className="relative min-w-0 overflow-hidden transition-[width,aspect-ratio] duration-300 ease-out motion-reduce:transition-none" style={{ aspectRatio: ratio, maxHeight: "var(--stage)", width: `min(100%, calc(var(--stage) * ${ratio.toFixed(4)}))` }}>
              <AnimatePresence initial={false} custom={direction}>
                <motion.div
                  key={`${item.id}-${at.image}`}
                  custom={direction}
                  initial={{ opacity: 0, x: direction * offset }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -direction * offset }}
                  transition={reduceMotion ? { duration: 0.15 } : { type: "spring", bounce: 0, duration: 0.35 }}
                  drag={canStep ? "x" : false}
                  dragSnapToOrigin
                  dragElastic={0.2}
                  onDragEnd={swipe}
                  className="absolute inset-0 touch-pan-y"
                >
                  <Image src={images[at.image]} alt={at.image === 0 ? item.title : `${item.title}, photo ${at.image + 1}`} fill draggable={false} sizes="(max-width: 640px) 90vw, 960px" onLoad={learnRatio(images[at.image])} className="pointer-events-none object-contain" />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        <div className="mak-modal grid gap-5 rounded-md px-5 py-6 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center sm:gap-12 sm:px-12 sm:py-8">
          <div aria-live="polite">
            <h2 id={titleId} className="font-display text-2xl font-medium">{item.title}</h2>
            {item.categories.length > 0 && <p className="mt-0.5 text-xs text-ink-soft">{item.categories.join(", ")}</p>}
            {item.description && <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-soft">{item.description}</p>}
          </div>
          <div className="flex gap-2 sm:flex-col">
            <Link href={inquiryHrefFor(item)} className="flex-1 border border-ink px-5 py-2 text-center text-xs font-medium transition-[color,background-color,transform] duration-100 hover:bg-charcoal hover:text-white active:scale-[0.97]">Make Inquiry</Link>
            {item.showShopNow !== false && <Link href={shopHrefFor(item)} className="flex-1 bg-mauve px-5 py-2 text-center text-xs font-medium text-white transition-[background-color,transform] duration-100 hover:bg-mauve-hover active:scale-[0.97]">Shop Now</Link>}
          </div>
          {(item.client || item.clientLogo) && (
            <div className="text-center sm:min-w-28">
              <p className="text-[10px] uppercase tracking-[0.14em] text-ink-soft">Made for</p>
              {item.clientLogo ? (
                <span className="relative mx-auto mt-1.5 block h-10 w-28"><Image src={item.clientLogo} alt={item.client || "Client logo"} fill sizes="112px" className="object-contain" /></span>
              ) : (
                <p className="mt-1 font-display text-base font-medium uppercase tracking-[0.12em]">{item.client}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
}
