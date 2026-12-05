import type { Metadata } from "next";
import { PortfolioGrid } from "@/components/inspiration/PortfolioGrid";
import { PageHero } from "@/components/shared/PageHero";
import { getInspiredText, getPortfolio } from "@/lib/repositories/content";

export const metadata: Metadata = { alternates: { canonical: "/get-inspired" },
  title: "Get Inspired",
  description: "A visual story from the Mak Artistry portfolio playground.",
};

export default async function GetInspiredPage({ searchParams }: { searchParams: Promise<{ project?: string }> }) {
  const [items, text, { project }] = await Promise.all([getPortfolio(), getInspiredText(), searchParams]);
  return (
    <div className="-mt-[72px]">
      <PageHero
        pageKey="get-inspired"
        title="A visual story"
        subtitle="Our portfolio playground"
        crumbs={[{ label: "Get Inspired" }]}
        image="/images/01JX65CE0WHFZRHZY9T5986SR8.webp"
      />
      <PortfolioGrid items={items} heading={text.gridHeading} openProject={project} />
      <section className="relative flex min-h-64 w-full items-center justify-center overflow-hidden px-5 py-12 text-center md:py-16">
        <div aria-hidden="true" className="absolute inset-0 bg-[url('/images/bg-main2.svg')] bg-center bg-no-repeat opacity-20" />
        <blockquote className="relative max-w-4xl pt-14">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 bg-gradient-to-tr from-mauve via-champagne to-mauve-soft bg-clip-text font-display text-8xl leading-none text-transparent lg:text-9xl">*</span>
          <p className="relative font-display text-lg font-medium text-ink/90 md:text-xl lg:text-2xl">
            {text.quoteLineOne}
            <br className="hidden sm:block" /> {text.quoteLineTwo}
          </p>
          <cite className="mt-3 block font-body text-sm not-italic uppercase text-ink/90">
            {text.quoteAuthor}
            {text.quoteRole && <span className="block text-xs normal-case text-ink-soft">{text.quoteRole}</span>}
          </cite>
        </blockquote>
      </section>
    </div>
  );
}
