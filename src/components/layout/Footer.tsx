"use client";

import Image from "next/image";
import { askAgain } from "@/lib/analytics/consent";
import type { SiteDetails } from "@/lib/data/content-defaults";
import Link from "next/link";
import { useState } from "react";
import { LIMIT_MESSAGE } from "@/lib/rate-limit-message";
import {
  FacebookIcon,
  InstagramIcon,
  PinterestIcon,
  TiktokIcon,
  XIcon,
} from "@/components/shared/SocialIcons";
import {
  CopyrightIcon,
  FooterMailIcon,
  FooterMapIcon,
  FooterPhoneIcon,
} from "@/components/shared/GradientIcons";

const BROWSE = [
  { label: "Home", href: "/" },
  { label: "Get Inspired", href: "/get-inspired" },
  { label: "Our Story", href: "/our-story" },
  { label: "Inside Our Mind", href: "/blog" },
  { label: "FAQs", href: "/faq" },
  { label: "Contact Us", href: "/contact" },
];

export function Footer({ site }: { site: SiteDetails }) {
  const socials = [
    { label: "Instagram", href: site.instagram, icon: InstagramIcon },
    { label: "X", href: site.x, icon: XIcon },
    { label: "Facebook", href: site.facebook, icon: FacebookIcon },
    { label: "TikTok", href: site.tiktok, icon: TiktokIcon },
    { label: "Pinterest", href: site.pinterest, icon: PinterestIcon },
  ];
  const contact = [
    { label: site.footerAddress, href: site.mapsUrl, icon: FooterMapIcon },
    { label: site.phone, href: site.phoneLink, icon: FooterPhoneIcon },
    { label: site.email, href: `mailto:${site.email}`, icon: FooterMailIcon },
  ];
  const [email, setEmail] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");

  async function subscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setState("loading");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      setProblem(res.status === 429 ? LIMIT_MESSAGE : null);
      setState(res.ok ? "done" : "error");
    } catch {
      setState("error");
    }
  }

  return (
    <footer className="relative overflow-hidden bg-charcoal font-body font-[450] text-canvas">
      <div className="absolute top-0 z-0 h-full w-full opacity-50 blur-xl mix-blend-exclusion" aria-hidden="true">
        <svg className="h-full w-full scale-200 mix-blend-color-dodge" fill="none" stroke="#222121" viewBox="0 0 268 180">
          <path
            d="M8 145.827C40.5 47.8272 55.5 8.49435 75.5 4.32712C88 0.327399 102.5 34.3273 102.5 34.3273C118.5 66.8274 135.292 113.661 135.5 114.327C139.5 125.327 145.5 136.827 145.5 136.827C153 150.827 162.5 150.827 164.5 150.827C165.5 150.827 175.5 151.827 188.5 131.827C204 105.827 202.5 98.3274 218.499 54.3236C218.499 54.3236 223.467 37.9793 231 37.8274C235.457 37.7375 238.5 43.3274 238.5 43.3274C245 53.3274 253.821 73.8274 259.499 104.824C262.223 119.694 265 132.827 263.5 143.327C263.5 143.327 263 153.827 256.999 154.824C254.5 155.239 249.501 153.831 243 143.327C233 125.827 223.5 75.3274 223.5 75.3274C223.5 75.3274 219.477 52.7097 212.5 38.3274C212.5 38.3274 205.5 21.3274 193.5 21.3274C188 21.3274 181.5 26.8274 177.5 36.3274C168.5 54.3274 158 90.3274 149.5 114.327C142.5 136.827 133.999 145.827 133.999 145.827C133.999 145.827 122 162.602 111.5 151.327C100 139.827 98 114.827 89.9999 89.8269C85.7227 78.1359 83 76.3656 79.5 75.8274C73.0001 74.8279 64 88.8274 64 88.8274C59 94.2819 40.9988 126.327 27.4999 154.827C21.4988 164.827 16.5 173.827 7.5 175.327C5.00013 175.327 4 173.327 4 166.827C4 159.827 8 145.827 8 145.827Z"
            strokeLinecap="round"
            strokeWidth="8"
          />
        </svg>
      </div>

      <div className="relative z-20 mx-auto w-full max-w-screen-xl px-4 py-12 md:px-8">
        <div className="md:flex md:flex-wrap md:justify-between lg:flex-nowrap">
          <div className="mb-6 flex flex-col items-start gap-4 md:mx-auto md:mb-0 lg:mx-0 xl:gap-6">
            <Link href="/" aria-label="Mak Artistry home" className="mx-0 flex items-center">
              <Image
                src="/images/light.svg"
                alt="Makartistry Logo"
                width={252}
                height={58}
                className="me-3 h-10 w-auto md:h-12 xl:h-16"
              />
            </Link>
            <p className="w-full text-sm font-normal leading-5 text-canvas md:w-80 md:text-start">
              {site.newsletterText}
            </p>
            {state === "done" ? (
              <p className="my-2 text-sm text-champagne">Thank you for subscribing!</p>
            ) : (
              <form method="post" className="mx-0 my-2 w-full sm:w-80" onSubmit={subscribe}>
                <label className="sr-only mb-2 text-sm font-medium" htmlFor="subscribe">
                  Subscribe
                </label>
                <div className="relative">
                  <input
                    id="subscribe"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    aria-describedby="helper-text-explanation"
                    placeholder="Email Address"
                    className="block w-full rounded-sm border-0 border-b border-canvas/40 bg-canvas/10 px-3 py-2 pr-24 text-sm font-normal text-canvas placeholder:text-canvas/40 focus:border-mauve focus:outline-none focus:ring-0"
                  />
                  <button
                    type="submit"
                    disabled={state === "loading"}
                    className="absolute end-0 top-0 rounded-none rounded-e-sm bg-canvas px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-champagne hover:text-ink disabled:opacity-60"
                  >
                    {state === "loading" ? "..." : "Subscribe"}
                  </button>
                  <p className="mt-2 text-xs font-normal text-canvas/60" id="helper-text-explanation">
                    We’ll never share your details. Read our{" "}
                    <Link className="font-medium text-champagne transition-all duration-75 hover:scale-95 hover:underline" href="/privacy-policy">
                      Privacy Policy
                    </Link>
                  </p>
                  {state === "error" && (
                    <p className="mt-2 text-xs text-red-300">{problem ?? "Something went wrong. Please try again."}</p>
                  )}
                </div>
              </form>
            )}
            <div className="mx-0 flex items-start gap-4">
              {socials.map(({ label, href, icon: Icon }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="flex size-4 items-center justify-center text-canvas transition duration-500 ease-in-out hover:text-champagne md:size-8"
                >
                  <Icon className="size-full" />
                </a>
              ))}
            </div>
          </div>

          <div className="mt-16 flex flex-col flex-wrap items-start justify-between gap-8 gap-y-8 sm:flex-row md:mx-auto md:mt-8 md:justify-around lg:mr-6 lg:mt-6 lg:gap-12">
            <nav className="flex w-32 flex-initial flex-col items-start gap-2" aria-label="Browse">
              <h2 className="mak-text-gradient mb-0 bg-clip-text font-display text-base font-medium uppercase md:mb-2 md:text-lg xl:mb-4">
                Browse
              </h2>
              <ul className="flex flex-col gap-1.5 text-xs font-[425] text-canvas md:text-sm">
                {BROWSE.map((item) => (
                  <li key={item.label} className="transition-all duration-500 ease-out hover:scale-95">
                    <Link
                      href={item.href}
                      className="transition-all duration-75 ease-out hover:scale-95 hover:text-champagne focus:text-mauve-soft"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav className="flex w-28 flex-col items-start gap-2 md:w-32" aria-label="Shop">
              <h2 className="mak-text-gradient mb-0 bg-clip-text font-display text-base font-medium uppercase md:mb-2 md:text-lg xl:mb-4">
                Shop
              </h2>
              <ul className="flex flex-col gap-1.5 text-xs font-[425] text-canvas md:text-sm">
                <li className="transition-all duration-500 ease-out hover:scale-95">
                  <Link
                    href="/custom-order"
                    className="transition duration-500 ease-in-out hover:text-champagne focus:text-mauve-soft"
                  >
                    Get a Quote
                  </Link>
                </li>
              </ul>
            </nav>

            <div className="flex flex-initial flex-col items-start gap-2">
              <h2 className="mak-text-gradient mb-0 bg-clip-text font-display text-base font-medium uppercase md:mb-2 md:text-lg xl:mb-4">
                Contact Us
              </h2>
              <div className="flex flex-col gap-2 text-xs font-[425] md:text-sm">
                <p className="self-stretch text-sm text-canvas">{site.contactIntro}</p>
                <ul className="flex flex-col gap-1.5 text-sm text-canvas">
                  {contact.map(({ label, href, icon: Icon }) => (
                    <li key={label} className="transition-all duration-500 ease-out hover:scale-95">
                      <a
                        className="flex flex-row items-center gap-2 text-xs underline-offset-4 transition duration-500 ease-in-out hover:underline"
                        href={href}
                      >
                        <Icon className="h-5 w-5" />
                        {label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-20 flex h-16 w-full items-center bg-gradient-to-l from-champagne from-[49%] via-champagne via-[64%] to-mauve to-[140%] px-8">
        <div className="flex w-full flex-col flex-wrap items-center justify-normal gap-2 text-center font-body text-xs font-[475] md:flex-row md:justify-between md:text-sm">
          <div className="order-last flex items-center gap-1 md:order-first md:gap-3">
            <CopyrightIcon className="w-4 md:w-5" />
            {site.copyright}
          </div>
          <ul className="flex list-none flex-row text-ink sm:content-center sm:items-center">
            <li className="transition-all duration-500 ease-out after:mx-0.5 after:text-ink after:content-['|'] hover:scale-95 sm:after:mx-2">
              <Link className="transition-all duration-500 ease-out hover:scale-95 hover:text-mauve" href="/privacy-policy">
                Privacy Policy
              </Link>
            </li>
            <li className="transition-all duration-500 ease-out after:mx-0.5 after:text-ink after:content-['|'] hover:scale-95 sm:after:mx-2">
              <Link className="transition-all duration-500 ease-out hover:scale-95 hover:text-mauve" href="/shipping-policy">
                Shipping Policy
              </Link>
            </li>
            <li className="transition-all duration-500 ease-out after:mx-0.5 after:text-ink after:content-['|'] hover:scale-95 sm:after:mx-2">
              <Link className="transition-all duration-500 ease-out hover:scale-95 hover:text-mauve" href="/terms-of-service">
                Terms of Use
              </Link>
            </li>
            {/* Changing your mind has to be as easy as agreeing was, so it sits with the policies. */}
            <li className="transition-all duration-500 ease-out hover:scale-95">
              <button type="button" onClick={askAgain} className="transition-all duration-500 ease-out hover:scale-95 hover:text-mauve">
                Cookie choices
              </button>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
