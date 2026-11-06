"use client";

import useEmblaCarousel from "embla-carousel-react";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";

type SampleCarouselProps = {
  images: string[];
  alt: string;
  sizes: string;
  eager?: boolean;
  fit?: "cover" | "contain";
  dotsClassName?: string;
};

// Samples sit under a swipeable strip. A single image needs no dots or dragging.
export function SampleCarousel({ images, alt, sizes, eager = false, fit = "cover", dotsClassName = "" }: SampleCarouselProps) {
  const many = images.length > 1;
  const [viewport, api] = useEmblaCarousel({ loop: many, watchDrag: many });
  const [selected, setSelected] = useState(0);

  const sync = useCallback(() => {
    if (api) setSelected(api.selectedScrollSnap());
  }, [api]);

  useEffect(() => {
    if (!api) return;
    api.on("select", sync);
    return () => {
      api.off("select", sync);
    };
  }, [api, sync]);

  return (
    <div role="group" aria-roledescription="carousel" aria-label={alt} className="relative h-full">
      <div ref={viewport} className="h-full overflow-hidden">
        <div className="flex h-full touch-pan-y">
          {images.map((src, index) => (
            <div key={src} className="relative h-full min-w-0 flex-[0_0_100%]">
              <Image src={src} alt={`${alt}, sample ${index + 1}`} fill sizes={sizes} loading={eager ? "eager" : undefined} className={fit === "cover" ? "object-cover" : "object-contain"} />
            </div>
          ))}
        </div>
      </div>
      {many && (
        <div className={`absolute bottom-1.5 left-1/2 flex -translate-x-1/2 items-center rounded-full px-1 ${dotsClassName}`}>
          {images.map((src, index) => (
            <button
              key={src}
              type="button"
              aria-label={`Show sample ${index + 1} of ${images.length}`}
              aria-current={index === selected}
              onClick={(event) => {
                event.stopPropagation();
                api?.scrollTo(index);
              }}
              className="flex h-6 items-center px-1"
            >
              <span className={`block h-1.5 rounded-full transition-[width,background-color] duration-200 ${index === selected ? "w-5 bg-mauve-soft" : "w-1.5 bg-ink/45"}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
