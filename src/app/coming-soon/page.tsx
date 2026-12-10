import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { LogoMark } from "@/components/shared/Logo";
import { getSiteDetails } from "@/lib/repositories/content";

// The holding page the public sees while the shop is being built. Staff who are signed in never
// reach it — src/proxy.ts lets them through to the real site. It deliberately carries no
// navigation: the only ways on from here are the two ways to reach a person.
export const metadata: Metadata = {
  title: "Under construction",
  description: "Mak Artistry is building a new home. Reach us on WhatsApp or Instagram in the meantime.",
  // The holding page must never take a real page's place in search results.
  robots: { index: false, follow: false },
};

/** Turns the stored phone number into a wa.me link, which wants digits and no plus sign. */
function whatsappHref(phoneLink: string, phone: string) {
  const digits = (phoneLink.replace(/^tel:/, "") || phone).replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}` : phoneLink;
}

export default async function ComingSoonPage() {
  const details = await getSiteDetails();

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 py-16 text-[#fff8f0]">
      <Image
        src="/images/sec1a.png"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />
      <div aria-hidden className="absolute inset-0 bg-[#222121]/60" />

      <div className="relative flex w-full max-w-3xl flex-col items-center text-center">
        <div className="flex items-center justify-center gap-5 sm:gap-7">
          <LogoMark className="h-14 w-auto shrink-0 sm:h-20" />
          <h1 className="font-display text-left text-3xl leading-[1.1] font-bold tracking-tight uppercase sm:text-5xl">
            This website is
            <br />
            under construction
          </h1>
        </div>

        <hr className="my-10 w-full border-t border-[#fff8f0]/70" />

        <div className="flex w-full flex-col gap-4 sm:flex-row sm:gap-6">
          <a
            href={whatsappHref(details.phoneLink, details.phone)}
            target="_blank"
            rel="noreferrer"
            className="flex-1 rounded-lg border border-[#fff8f0]/80 px-8 py-4 text-sm tracking-[0.12em] uppercase transition-colors hover:bg-[#fff8f0] hover:text-[#222121] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff8f0]"
          >
            WhatsApp / Call
          </a>
          <a
            href={details.instagram}
            target="_blank"
            rel="noreferrer"
            className="flex-1 rounded-lg border border-[#fff8f0]/80 px-8 py-4 text-sm tracking-[0.12em] uppercase transition-colors hover:bg-[#fff8f0] hover:text-[#222121] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff8f0]"
          >
            Instagram
          </a>
        </div>

        {/* The way back in while the site is shut. Signing in as staff lifts the gate for that
            session, so the real site is reachable straight afterwards. Quiet on purpose: it is a
            staff door, not a third thing to offer a customer. */}
        <Link
          href="/login"
          className="mt-10 rounded-sm text-xs tracking-[0.18em] text-[#fff8f0]/70 uppercase underline-offset-4 transition-colors hover:text-[#fff8f0] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#fff8f0]"
        >
          Admin sign in
        </Link>
      </div>
    </main>
  );
}
