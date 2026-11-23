"use client";

import Image from "next/image";
import { useCallback, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useProductImages } from "./ProductImages";

export function Gallery(props: { images: string[]; title: string; contain?: boolean }) {
  const chosen = useProductImages().images;
  const images = chosen?.length ? chosen : props.images;
  // A new set of photos starts again from its first one.
  return <Slides key={images.join(" ")} {...props} images={images} />;
}

function Slides({
  images,
  title,
  contain = false,
}: {
  images: string[];
  title: string;
  contain?: boolean;
}) {
  const [index, setIndex] = useState(0);

  const prev = useCallback(
    () => setIndex((i) => (i - 1 + images.length) % images.length),
    [images.length]
  );
  const next = useCallback(
    () => setIndex((i) => (i + 1) % images.length),
    [images.length]
  );

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label={`${title} images`}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") prev();
        if (e.key === "ArrowRight") next();
      }}
    >
      <div className="relative aspect-square overflow-hidden bg-canvas-soft">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={index}
            initial={{ opacity: 0, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="absolute inset-0"
          >
            <Image
              src={images[index]}
              alt={`${title} — image ${index + 1} of ${images.length}`}
              fill
              priority={index === 0}
              sizes="(max-width: 1024px) 100vw, 560px"
              className={contain ? "object-contain p-8" : "object-cover"}
            />
          </motion.div>
        </AnimatePresence>

        {images.length > 1 && (
          <>
            <button
              aria-label="Previous image"
              onClick={prev}
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-2 text-ink shadow-sm transition-colors hover:bg-white"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
            </button>
            <button
              aria-label="Next image"
              onClick={next}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-2 text-ink shadow-sm transition-colors hover:bg-white"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
            </button>
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
              {images.map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 w-1.5 rounded-full transition-colors ${
                    i === index ? "bg-mauve" : "bg-white/70"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="no-scrollbar mt-4 flex gap-3 overflow-x-auto">
          {images.map((src, i) => (
            <button
              key={src}
              aria-label={`Show image ${i + 1}`}
              aria-current={i === index}
              onClick={() => setIndex(i)}
              className={`relative h-20 w-20 shrink-0 overflow-hidden border transition-colors duration-150 ${
                i === index ? "border-ink" : "border-line hover:border-line-strong"
              }`}
            >
              <Image
                src={src}
                alt=""
                fill
                sizes="80px"
                // Same file as the eager main image, so it must not be lazy.
                loading={i === 0 ? "eager" : undefined}
                className={contain ? "object-contain p-2" : "object-cover"}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
