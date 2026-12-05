import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import { ScrollingPortfolio } from "@/components/home/ScrollingPortfolio";
import { CallToAction } from "@/components/home/CallToAction";
import { PublicEditLink } from "@/components/admin/PublicEditControls";
import { RichParagraphs } from "@/components/blog/ArticleBody";
import { getClientLogos, getOurStory, getTeam } from "@/lib/repositories/content";
import { getPageHeader } from "@/lib/repositories/site-content";

export const metadata: Metadata = { alternates: { canonical: "/our-story" }, title: "Our Story" };

function Breadcrumb() {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="inline-flex items-center space-x-1 text-canvas">
        <li>
          <Link href="/" aria-label="Home" className="inline-flex items-center text-xs hover:text-champagne hover:underline md:text-sm">
            <Home className="size-5" strokeWidth={1.5} />
          </Link>
        </li>
        <li className="flex items-end">
          <ChevronRight className="size-4 text-blush" strokeWidth={2} />
          <Link href="/our-story" className="ms-0.5 text-xs hover:text-champagne hover:underline md:text-sm">
            About Us
          </Link>
        </li>
        <li className="flex items-end" aria-current="page">
          <ChevronRight className="size-4 text-blush" strokeWidth={2} />
          <span className="ms-0.5 text-xs font-medium md:text-sm">Our Story</span>
        </li>
      </ol>
    </nav>
  );
}

export default async function OurStoryPage() {
  const [managedHeader, story, team, logos] = await Promise.all([getPageHeader("our-story"), getOurStory(), getTeam(), getClientLogos()]);
  return (
    <div className="-mt-[72px] bg-canvas">
      <section className="relative flex h-64 w-full items-center justify-between overflow-hidden bg-charcoal/40 bg-cover bg-bottom bg-blend-overlay pt-16 sm:h-72 md:h-80 xl:h-96">
        <PublicEditLink
          capability="siteContent"
          href={managedHeader?.adminEditHref ?? "/admin/site-content#page-header-our-story"}
          label="Edit Our Story page header"
          className="absolute right-5 top-20 sm:right-8"
        />
        <Image
          src={managedHeader?.image ?? "/images/default-slide-3.webp"}
          alt={managedHeader?.alt ?? ""}
          fill
          priority
          sizes="100vw"
          className="object-cover"
          style={{ objectPosition: `${managedHeader?.focalX ?? 50}% ${managedHeader?.focalY ?? 100}%` }}
        />
        <div className="absolute inset-0 bg-charcoal" style={{ opacity: (managedHeader?.overlay ?? 35) / 100 }} />
        <div className="relative z-10 mx-auto flex w-full flex-col items-start gap-4 px-8 sm:px-16 md:px-20">
          <Breadcrumb />
          <h1 className="font-display text-[36px] font-medium leading-none tracking-tight text-canvas md:text-[48px] lg:text-[56px]">
            {managedHeader?.title ?? "Our Story"}
          </h1>
          {managedHeader?.subtitle && (
            <p className="max-w-xl text-sm text-canvas/85 md:text-base">{managedHeader.subtitle}</p>
          )}
        </div>
      </section>

      <section className="mak-art-bg relative overflow-hidden">
        <div className="relative z-10 mx-auto my-12 flex flex-col items-start gap-12 px-4 md:mx-10 md:my-16 md:px-8 lg:mx-20 lg:my-20 lg:px-16">
          <div className="flex flex-col items-center gap-4 self-stretch">
            <h2 className="font-display text-xl font-medium leading-none tracking-tight text-ink sm:text-2xl md:text-3xl lg:text-4xl">
              {story.introHeading}
            </h2>
            <RichParagraphs doc={story.intro} className="max-w-5xl text-center text-sm font-normal text-ink md:text-base" strongClassName="font-medium" />
          </div>
        </div>

        <div className="mb-16 flex h-full w-full flex-col gap-1 px-6 md:gap-24 md:px-0">
          <div className="ml-auto flex h-full w-full flex-col justify-between overflow-hidden rounded-t-2xl bg-[#baa8b41a] backdrop-blur-sm md:h-80 md:w-[92%] md:flex-row md:rounded-none md:rounded-tl-2xl lg:h-96 lg:w-[90%] lg:rounded-tl-3xl">
            <article className="m-auto flex w-full flex-col gap-4 p-8 text-center md:w-2/5 md:p-6 md:text-left lg:p-12">
              <h2 className="font-display text-lg font-medium md:text-xl lg:text-2xl">{story.whatHeading}</h2>
              <RichParagraphs doc={story.what} className="text-left text-xs font-normal text-ink/90 lg:text-sm" strongClassName="font-medium" />
            </article>
            <div className="relative h-60 w-full md:h-auto md:w-1/2 lg:w-3/5">
              <Image src={story.whatImage} alt="" fill sizes="(max-width: 768px) 100vw, 55vw" className="object-cover grayscale" />
            </div>
          </div>

          <div className="mr-auto flex h-full w-full flex-col-reverse justify-between overflow-hidden rounded-b-2xl bg-[#baa8b41a] backdrop-blur-sm md:h-80 md:w-[92%] md:flex-row-reverse md:rounded-none md:rounded-tr-2xl lg:h-96 lg:w-[90%] lg:rounded-tr-3xl">
            <article className="m-auto flex w-full flex-col gap-4 p-8 text-center md:w-2/5 md:p-6 md:text-left lg:p-12">
              <h2 className="font-display text-lg font-medium md:text-xl lg:text-2xl">{story.whyHeading}</h2>
              <RichParagraphs doc={story.why} className="text-left text-xs font-normal text-ink/90 lg:text-sm" />
            </article>
            <div className="relative h-60 w-full md:h-auto md:w-1/2 lg:w-3/5">
              <Image src={story.whyImage} alt="" fill sizes="(max-width: 768px) 100vw, 55vw" className="object-cover" />
            </div>
          </div>
        </div>
      </section>

      <ScrollingPortfolio logos={logos} />

      <section className="mak-art-bg relative flex min-h-fit w-full items-center justify-center overflow-hidden px-8 py-24 md:px-20 lg:px-32 xl:px-40">
        <div className="relative z-10 flex flex-col items-center gap-14">
          <div className="flex w-fit flex-col gap-2 text-center">
            <h2 className="font-display text-xl font-medium leading-none tracking-tight text-ink sm:text-2xl md:text-3xl lg:text-4xl">
              {story.brandHeading}
            </h2>
          </div>
          <div className="flex flex-col gap-20">
            <div className="flex flex-col items-start justify-center gap-4 sm:gap-8 md:flex-row md:gap-12 lg:gap-16">
              <div className="flex w-full flex-col gap-4 md:my-8 md:w-3/5 lg:gap-4">
                <h3 className="font-display text-base font-medium tracking-tight text-ink/90 sm:text-lg md:text-xl lg:text-2xl">
                  {story.greetingHeading}
                </h3>
                <RichParagraphs doc={story.greeting} className="text-xs font-normal leading-relaxed text-ink/90 md:text-sm lg:text-base lg:leading-relaxed" strongClassName="font-medium text-mauve" trailing={<><br /><span className="font-medium hidden pt-2 md:block "> - {story.signature}</span></>} />
                <div className="flex flex-row gap-8">
                  <div className="flex flex-col gap-2 mt-4">
                    <h2 className="font-display text-xl font-medium sm:text-2xl md:text-3xl lg:text-4xl text-mauve">{story.statOneValue}</h2>
                    <p className="text-xs font-normal leading-relaxed text-ink/90 md:text-sm lg:text-base lg:leading-relaxed">{story.statOneLabel}</p>
                  </div>
                  <div className="flex flex-col gap-2 mt-4">
                    <h2 className="font-display text-xl font-medium sm:text-2xl md:text-3xl lg:text-4xl text-mauve">{story.statTwoValue}</h2>
                    <p className="text-xs font-normal leading-relaxed text-ink/90 md:text-sm lg:text-base lg:leading-relaxed">{story.statTwoLabel}</p>
                  </div>
                </div>
              </div>
              <figure className="mx-auto sm:my-4 md:my-8 lg:my-0 lg:h-80 xl:h-96">
                <Image src={story.portrait} alt="Mosopefoluwa Kara" width={360} height={480} className="mx-auto h-full w-auto rounded object-cover" />
                <span className="font-medium pt-2 block md:hidden text-xs md:text-left md:text-sm lg:text-base"> - {story.signature}</span>
              </figure>
            </div>

            <div className="flex flex-col justify-around gap-8 sm:flex-row sm:gap-0">
              {team.map((member) => (
                <div key={member.id} className="flex flex-col items-center gap-2 sm:gap-4">
                  <div className="relative size-40 overflow-hidden rounded-[38%_62%_58%_42%/45%_38%_62%_55%] sm:size-40 md:w-30 lg:w-30 xl:size-[200px]">
                    <Image src={member.image} alt={member.name} fill sizes="(max-width: 640px) 96px, 264px" className="object-cover grayscale transition duration-700 ease-out hover:scale-[1.025] cursor-pointer hover:grayscale-0" />
                  </div>
                  <figure className="flex flex-col gap-0 text-center sm:gap-1">
                    <h4 className="font-display text-sm font-medium text-ink/90 md:text-lg lg:text-xl">{member.name}</h4>
                    <figcaption className="text-xs text-ink-muted">{member.role}</figcaption>
                  </figure>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="relative flex w-full items-center justify-center overflow-hidden py-8 md:py-12 xl:h-80">
        <div className="absolute inset-0 bg-[url('/images/bg-main2.svg')] bg-center opacity-40" aria-hidden="true" />
        <div className="relative z-10 flex items-center justify-center">
          <div className="flex flex-col items-center justify-between gap-1.5 self-stretch">
            <blockquote className="relative px-8 pt-12 text-center md:pt-20">
              <p className="font-display text-lg font-medium text-ink/90 md:text-xl lg:text-2xl">
                <span className="absolute inset-x-0 -top-0 -z-10 block bg-gradient-to-tr from-mauve via-champagne to-mauve-soft bg-clip-text text-8xl text-transparent md:top-4 lg:top-0 lg:text-9xl">
                  *
                </span>
                <strong className="font-medium pt-5 block md:pt-0">{story.quoteLineOne} <br className="md:hidden"/> {story.quoteLineTwo}</strong>
              </p>
            </blockquote>
            <cite className="block text-center text-sm font-normal not-italic uppercase text-ink/90">
              <span className="block">{story.quoteAuthor}</span>
              <span className="block text-xs text-ink-muted">{story.quoteRole}</span>
            </cite>
          </div>
        </div>
      </section>
    <CallToAction 
        title={story.ctaTitle} 
        description="" 
        link="/shop" 
        linkText={story.ctaButton} 
      />
    </div>
  );
}
