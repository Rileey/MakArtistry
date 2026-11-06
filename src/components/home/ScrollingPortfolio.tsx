import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ClientLogo } from "@/lib/data/content-defaults";

function LogoRow({ logos }: { logos: ClientLogo[] }) {
  return (
    <div className="flex shrink-0 items-center gap-6 py-2 pr-6 opacity-80 mix-blend-luminosity md:gap-10 md:pr-10 lg:gap-14 lg:pr-14">
      {logos.map((logo) => (
        <div key={logo.id} className={`relative w-32 shrink-0 ${logo.className}`}>
          <Image
            src={logo.image}
            alt={logo.alt}
            fill
            sizes="128px"
            className="object-contain"
          />
        </div>
      ))}
    </div>
  );
}

export function ScrollingPortfolio({ logos }: { logos: ClientLogo[] }) {
  return (
    <section className="relative flex h-48 items-center justify-center overflow-hidden bg-charcoal font-display text-canvas">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[url('/images/bg-main2.svg')] bg-center opacity-[0.035]"
      />
      <div className="group relative z-10 flex w-full flex-col items-center text-center">
        <div className="relative w-full max-w-md overflow-hidden bg-transparent py-3 sm:max-w-xl md:max-w-4xl lg:max-w-7xl">
          <div className="mak-marquee flex transition-all duration-700 ease-out group-hover:opacity-25 group-hover:blur-[2px]">
            <LogoRow logos={logos} />
            <LogoRow logos={logos} />
          </div>
        </div>
        <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-700 group-hover:opacity-100">
          <span className="px-4 py-2 text-xs font-medium text-canvas sm:text-sm xl:text-base">
            Get Inspired ,
          </span>
          <Link
            href="/get-inspired"
            className="inline-flex items-end gap-1 border-b-2 border-canvas/90 px-0 py-1 text-xs font-medium text-canvas transition-all duration-300 hover:scale-95 hover:border-canvas/70 hover:text-canvas/80 xl:text-sm"
          >
            View portfolio
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
          </Link>
        </div>
      </div>
    </section>
  );
}
