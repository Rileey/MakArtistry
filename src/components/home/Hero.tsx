"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PublicEditLink } from "@/components/admin/PublicEditControls";

export type HeroSlide = {
  adminEditHref?: string;
  image: string;
  alt: string;
  title: string;
  subtitle: string;
  description: string;
  focalX?: number;
  focalY?: number;
  overlay?: number;
};

const FALLBACK_SLIDES: HeroSlide[] = [
  {
    image: "/images/sec1a.png",
    alt: "Vibrant abstract painting with swirling blue and light pink hues on a canvas.",
    title: "Crafting memories",
    subtitle: "telling stories through everyday art",
    description:
      "Create digital designs and print art for your brand, event and lifestyle.",
  },
  {
    image: "/images/sec1b.png",
    alt: "Vibrant abstract painting with swirling red, yellow, and pink hues on a canvas.",
    title: "Printed with love",
    subtitle: "art that lives in your space",
    description:
      "From canvas to keepsakes, bring beautiful prints into every corner of your world.",
  },
  {
    image: "/images/default-slide-3.webp",
    alt: "Vibrant abstract painting with swirling blue and purple hues on a canvas.",
    title: "Made for moments",
    subtitle: "designs for every celebration",
    description:
      "Custom invitations and gifts crafted to make your occasion unforgettable.",
  },
];

export function Hero({ slides = FALLBACK_SLIDES }: { slides?: HeroSlide[] }) {
  const [index, setIndex] = useState(0);

  const next = useCallback(() => setIndex((i) => (i + 1) % slides.length), [slides.length]);

  useEffect(() => {
    const id = setInterval(next, 4000);
    return () => clearInterval(id);
  }, [next]);

  const active = slides[index] ?? FALLBACK_SLIDES[0];

  return (
    <section
      className="relative flex min-h-[clamp(620px,78vh,860px)] items-center justify-center overflow-hidden pt-[72px]"
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured artwork"
    >
      <PublicEditLink
        capability="siteContent"
        href={active.adminEditHref ?? "/admin/site-content#hero-slide-new"}
        label={`Edit homepage slide: ${active.title}`}
        className="absolute right-5 top-24 md:right-8"
      />
      {/* Slide image — sizing/spacing left untouched */}
      <AnimatePresence initial={false}>
        <motion.div
          key={active.image}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1 }}
          className="absolute inset-0"
          aria-hidden="true"
        >
          <Image
            src={active.image}
            alt=""
            fill
            priority={index === 0}
            sizes="100vw"
            className="object-cover"
            style={{ objectPosition: `${active.focalX ?? 50}% ${active.focalY ?? 50}%` }}
          />
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-0 bg-charcoal" style={{ opacity: (active.overlay ?? 52) / 100 }} />
      {/* Darken the base so the drip blends into the hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-44 bg-gradient-to-t from-charcoal via-charcoal/70 to-transparent"
      />

      {/* Write-up — same type scale, colours and spacing, now per slide */}
      <div className="relative mx-auto max-w-[900px] px-10 pt-3 md:pt-0 text-center text-white">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={index}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="font-display text-[33px] font-normal text-[#f3d9d1] leading-[0.6] md:text-[72px] lg:text-[84px]">
              {active.title}
              <br />
              <span className="text-[17px] font-medium leading-tight text-[#d5beb7] md:text-[35px] lg:text-[40px]">
                {active.subtitle}
              </span>
            </h1>
            <p className="mx-auto mt-2 md:mt-3 max-w-2xl text-[12px] leading-[1.2] text-base text-[#fff8f0b3] md:text-lg">
              {active.description}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Pause / play autoplay */}

      {/* Slide indicators */}

      {/* Bend + drip beneath the arrow: flat white bars either side of a
          centred SVG that coves concavely down into a rounded dark pendant. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex h-12 items-stretch text-canvas">
        <div className="flex-1 bg-canvas" />
        <svg
          className="h-full w-[160px] shrink-0 bottom-0"
          width="160"
          height="48"
          viewBox="0 0 160 48"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            fill="currentColor"
            d="M0,48 L0,0 L42,0 A20,20 0 0 1 62,20 L62,30 A18,18 0 0 0 98,30 L98,20 A20,20 0 0 1 118,0 L160,0 L160,48 Z"
          />
        </svg>
        <div className="flex-1 bg-canvas" />
      </div>

      {/* Arrow — floats free above the drip, no circle */}
      <a
        href="#products"
        aria-label="Scroll to products"
        className="absolute bottom-[10px] left-1/2 z-20 -translate-x-1/2 text-white/90"
      >
        <svg
          className="h-20 w-8 animate-bounce"
          viewBox="0 0 24 60"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 3 V46" />
          <path d="M7 40 L12 46 L17 40" />
        </svg>
      </a>
    </section>
  );
}
