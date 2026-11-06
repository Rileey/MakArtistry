"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { formatNaira } from "@/lib/data/products";
import { CoachMark } from "./CoachMark";
import { SampleCarousel } from "./SampleCarousel";

const TOUR_SEEN = "mak-illustration-tour-seen";
const noSubscription = () => () => {};

type PickerProduct = { slug: string; title: string; subtitle: string; images: string[]; from: number; to: number };
type PickerText = { chooseHeading: string; chooseIntro: string; tourOneTitle: string; tourOneText: string; tourTwoTitle: string; tourTwoText: string };

export function IllustrationPicker({ products, text }: { products: PickerProduct[]; text: PickerText }) {
  const router = useRouter();
  const [selected, setSelected] = useState("");
  const [problem, setProblem] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const tourSeen = useSyncExternalStore(noSubscription, () => localStorage.getItem(TOUR_SEEN) !== null, () => true);
  const touring = !tourSeen && tourStep < 2;
  const dots = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!touring) return;
    (tourStep === 0 ? dots : next).current?.scrollIntoView({ block: "center" });
  }, [touring, tourStep]);

  function closeHint() {
    if (tourStep === 1) localStorage.setItem(TOUR_SEEN, "yes");
    setTourStep((step) => step + 1);
  }

  function goToNext() {
    if (!selected) return setProblem(true);
    router.push(`/shop/${selected}`);
  }

  return (
    <section className="mx-auto mt-16 max-w-[1000px] md:mt-24">
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="font-display text-2xl font-medium md:text-3xl">{text.chooseHeading}</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">{text.chooseIntro}</p>
      </div>

      {touring && <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[60] bg-ink/40" />}

      <ul role="radiogroup" aria-label={text.chooseHeading} className="mt-10 grid gap-6 sm:grid-cols-3">
        {products.map((product, index) => {
          const active = product.slug === selected;
          const firstDuringTour = touring && tourStep === 0 && index === 0;
          return (
            <li key={product.slug} className={`relative p-2 transition-colors duration-150 ${active ? "bg-mauve-pale/50 outline outline-1 outline-mauve" : ""}`}>
              <div ref={firstDuringTour ? dots : undefined} className="relative aspect-[8/9]">
                <div className="absolute inset-0 overflow-hidden bg-surface" onClick={() => { setSelected(product.slug); setProblem(false); }}>
                  <SampleCarousel images={product.images} alt={product.title} sizes="(min-width: 640px) 30vw, 90vw" dotsClassName={firstDuringTour ? "z-[61] bg-surface" : "bg-surface/70"} />
                </div>
                {firstDuringTour && <CoachMark title={text.tourOneTitle} text={text.tourOneText} pointer="bottom" onClose={closeHint} className="bottom-10 left-1/2 -translate-x-1/2" />}
              </div>
              <label className="mt-3 block cursor-pointer rounded-sm px-1 pb-2 text-center has-focus-visible:outline-2 has-focus-visible:outline-mauve">
                <input type="radio" name="illustration-type" value={product.slug} checked={active} onChange={() => { setSelected(product.slug); setProblem(false); }} className="sr-only" />
                <span className="block font-display text-lg font-medium">{product.title}</span>
                <span className="mt-1 block text-xs leading-relaxed text-ink-soft">{product.subtitle}</span>
                <span className="mt-2 block text-sm text-mauve-deep">{formatNaira(product.from)} — {formatNaira(product.to)}</span>
              </label>
            </li>
          );
        })}
      </ul>

      <div className="mt-8 flex flex-col items-end gap-2">
        {problem && <p role="alert" className="text-sm text-red-700">Choose an illustration type to continue.</p>}
        <div ref={next} className={`relative ${touring && tourStep === 1 ? "z-[61]" : ""}`}>
          {touring && tourStep === 1 && <CoachMark title={text.tourTwoTitle} text={text.tourTwoText} pointer="right" onClose={closeHint} className="bottom-0 right-[calc(100%+1rem)] max-sm:bottom-[calc(100%+1rem)] max-sm:right-0" />}
          <button type="button" onClick={goToNext} className="flex items-center gap-2 bg-mauve px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-mauve-hover active:scale-[0.97]">
            Next step
            <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
