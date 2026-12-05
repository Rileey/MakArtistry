import Image from "next/image";
import { ProductCard } from "@/components/shop/ProductCard";
import { Hero } from "@/components/home/Hero";
import { Testimonials } from "@/components/home/Testimonials";
import { FaqPreview } from "@/components/home/FaqPreview";
import { FeaturedBlogPosts } from "@/components/home/FeaturedBlogPosts";
import { ScrollingPortfolio } from "@/components/home/ScrollingPortfolio";
import { Reveal } from "@/components/shared/Reveal";
import Link from "next/link";
import { CallToAction } from "@/components/home/CallToAction";
import { getClientLogos, getFaqs, getHomeText, getTestimonials, getValues, homeFaqs } from "@/lib/repositories/content";
import { getHomeHeroSlides } from "@/lib/repositories/site-content";
import { getPublishedCategories, getPublishedProducts } from "@/lib/repositories/products";
import { selectFeaturedProducts } from "@/lib/catalog";

import type { Metadata } from "next";

// The home page is the one that should answer for the bare domain.
export const metadata: Metadata = { alternates: { canonical: "/" } };

const STEPS = [
  {
    n: 1,
    title: "Select Product",
    text: "Choose your preferred product, select a desired style or define yours.",
  },
  {
    n: 2,
    title: "Customize",
    text: "Personalise your choices with custom options like your own pictures, text, illustration, brand colours and more.",
  },
  {
    n: 3,
    title: "Review Quote",
    text: "Receive an immediate quote for specific items, showing the total cost of your final order.",
  },
  {
    n: 4,
    title: "Place Order",
    text: "Complete your order and let's craft your story!",
  },
];

export default async function HomePage() {
  const [heroSlides, products, shopCategories, testimonials, faqs, values, logos, text] = await Promise.all([getHomeHeroSlides(), getPublishedProducts(), getPublishedCategories(), getTestimonials(), getFaqs(), getValues(), getClientLogos(), getHomeText()]);
  const featured = selectFeaturedProducts(shopCategories, products);

  return (
    <div className="-mt-[72px]">
      {/* Hero */}
      <Hero slides={heroSlides} />

      {/* Our Products */}
      <section id="products" className="mak-art-bg scroll-mt-24 py-16 md:py-20">
        <div className="mx-auto max-w-[1240px] px-5 md:px-8 lg:px-12">
          <Reveal>
            <h2 className="text-center font-display text-2xl font-medium tracking-tight md:text-3xl lg:text-4xl">
              {text.productsHeading}
            </h2>
          </Reveal>
          <div className="mt-12 grid min-h-[24.5rem] grid-cols-1 gap-8 rounded-xl bg-canvas-soft/70 p-4 backdrop-blur-sm sm:grid-cols-3">
            {featured.map((p, i) => (
              <Reveal key={p.slug} delay={i * 0.08}>
                <ProductCard product={p} variant="editorial" />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 4 steps */}
      <section className="mak-art-bg pb-16 md:py-24">
        <div className="mx-auto max-w-[1280px] px-5 md:px-8 lg:px-12">
          <Reveal>
            <div className="mx-auto max-w-3xl text-center">
              <h2 className="font-display text-[20px] font-medium leading-tight tracking-tight md:text-3xl lg:text-4xl">
                {text.stepsHeading}
              </h2>
              <p className="text-[12px] md:text-[14px] md:mt-3 leading-relaxed text-ink-soft md:text-base">
                {text.stepsIntro}
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <Image
              src="/images/27053.svg"
              alt={STEPS.map((step) => `${step.n}. ${step.title}: ${step.text}`).join(" ")}
              width={1200}
              height={520}
              sizes="(max-width: 768px) 0px, 1120px"
              className="mx-auto mt-16 hidden w-full max-w-6xl px-4 object-contain md:block lg:px-16"
            />
            <Image
              src="/images/39835.svg"
              alt={STEPS.map((step) => `${step.n}. ${step.title}: ${step.text}`).join(" ")}
              width={460}
              height={740}
              sizes="(max-width: 768px) 100vw, 0px"
              className="mx-auto mt-12 block w-full max-w-md scale-105 px-4 object-contain md:hidden"
            />
          </Reveal>
          <div className="flex flex-col items-center mt-12">
          <Link
          href="/shop"
          className="w-fit border-b-2 border-ink px-0 py-1 text-xs font-medium text-ink transition-all duration-300 hover:scale-95 hover:border-mauve hover:text-mauve xl:text-sm"
          >
          {text.stepsButton}
          </Link>
          </div>
        </div>
      </section>

      {/* Value strip */}
      <section className="relative overflow-hidden bg-charcoal py-16 text-white md:py-20">
        <div
          aria-hidden="true"
          className="absolute -left-16 top-0 h-44 w-44 rounded-full border-[18px] border-white/5"
        />
        <div
          aria-hidden="true"
          className="absolute -right-12 bottom-0 h-36 w-36 rounded-full border-[14px] border-white/5"
        />
        <div className="relative mx-auto grid max-w-[1240px] grid-cols-1 gap-10 px-5 sm:grid-cols-3 md:px-8 lg:px-12">
          {values.map((v) => (
            <div
              key={v.id}
              className="text-center sm:border-r sm:border-white/10 sm:last:border-r-0"
            >
              <div className="relative mx-auto h-10 w-10 md:h-12 md:w-12">
                <Image src={v.icon} alt="" fill sizes="48px" className="object-contain" />
              </div>
              <h3 className="mak-text-gradient mt-3 font-display text-xl font-medium md:text-2xl">
                {v.title}
              </h3>
              <p className="mx-auto mt-1.5 max-w-[240px] text-xs leading-relaxed text-white/60">
                {v.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      <Testimonials items={testimonials} heading={text.testimonialsHeading} intro={text.testimonialsIntro} />
      <FaqPreview items={homeFaqs(faqs)} text={text} />
      <ScrollingPortfolio logos={logos} />
      <CallToAction 
        title={text.ctaTitle} 
        description={text.ctaDescription} 
        link="/custom-order" 
        linkText={text.ctaButton} 
      />
      <FeaturedBlogPosts heading={text.blogHeading} intro={text.blogIntro} />
    </div>
  );
}
