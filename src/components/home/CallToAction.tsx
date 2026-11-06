import Link from "next/link";
import type { ReactNode } from "react";

export function CallToAction({title, description, link, linkText}: {title: string, description: ReactNode, link: string, linkText: string}) {

  return (
    <section className="mak-art-bg flex w-full bg-mauve-pale/20 items-center justify-center">
      <div className={`relative z-10 flex h-fit w-full flex-col items-center justify-center px-5 py-14 md:px-16 md:pb-19 md:pt-28 ${description ? "gap-12" : "gap-6"}`}>
        <div className="max-w-3xl text-center">
          <h2 className="font-display text-2xl font-medium leading-none tracking-tight text-ink md:text-3xl lg:text-4xl">
            {title}
          </h2>
          {description && (
            <p className="mt-4 text-sm text-ink-soft md:text-base">
              {description}
            </p>
          )}
        </div>
        <Link
          href={link}
          className="w-fit border-b-2 border-ink px-0 pt-5 text-xs font-medium text-ink transition-all duration-300 hover:scale-95 hover:border-mauve hover:text-mauve xl:text-sm"
        >
          {linkText}
        </Link>
      </div>
    </section>
  );
}
