"use client";

import Image from "next/image";
import Link from "next/link";
import { useReducedMotion } from "framer-motion";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type CategoryTile = { title: string; image: string; href: string };

// The loop needs more tiles than fit on the widest screen, so a short list repeats. Repeats are hidden from keyboards and screen readers.
const MIN_SLIDES = 10;

export function NeedMoreCarousel({ heading, tiles }: { heading: string; tiles: CategoryTile[] }) {
  const reduceMotion = useReducedMotion();
  const [viewport, carousel] = useEmblaCarousel({ loop: true, align: "center" });
  const repeats = Math.ceil(MIN_SLIDES / tiles.length);
  const slides = Array.from({ length: repeats }, (_, round) => tiles.map((tile) => ({ ...tile, round }))).flat();
  const arrowClass = "flex size-10 items-center justify-center rounded-full transition-[color,transform] duration-100 hover:text-mauve active:scale-90";

  return (
    <section aria-labelledby="need-more" className="overflow-hidden py-20">
      <h2 id="need-more" className="text-center font-display text-2xl font-medium">{heading}</h2>
      <div ref={viewport} className="mt-10 overflow-hidden">
        <div className="flex touch-pan-y">
          {slides.map(({ title, image, href, round }) => (
            <div key={`${href}-${round}`} aria-hidden={round > 0 || undefined} className="min-w-0 flex-[0_0_68%] pl-4 sm:flex-[0_0_38%] sm:pl-6 md:flex-[0_0_28%] lg:flex-[0_0_22%] xl:flex-[0_0_19.5%] xl:pl-8">
              <Link href={href} tabIndex={round > 0 ? -1 : undefined} className="group block">
                <span className="relative block aspect-[9/10] overflow-hidden rounded-md bg-canvas-soft">
                  <Image src={image} alt="" fill draggable={false} sizes="(max-width: 640px) 68vw, (max-width: 1024px) 38vw, 300px" className="object-cover transition-transform duration-500 group-hover:scale-[1.035]" />
                </span>
                <span className="mt-3 block text-center text-sm font-medium transition-colors group-hover:text-mauve">{title}</span>
              </Link>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-6 flex justify-center gap-1">
        <button type="button" aria-label="Previous categories" onClick={() => carousel?.scrollPrev(Boolean(reduceMotion))} className={arrowClass}><ChevronLeft className="size-5" strokeWidth={1.5} /></button>
        <button type="button" aria-label="Next categories" onClick={() => carousel?.scrollNext(Boolean(reduceMotion))} className={arrowClass}><ChevronRight className="size-5" strokeWidth={1.5} /></button>
      </div>
    </section>
  );
}
