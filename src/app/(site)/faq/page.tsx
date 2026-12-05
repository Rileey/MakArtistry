import type { Metadata } from "next";
import { PageHero } from "@/components/shared/PageHero";
import { getFaqText, getFaqs } from "@/lib/repositories/content";
import { FaqBrowser } from "@/components/faq/FaqBrowser";

export const metadata: Metadata = { alternates: { canonical: "/faq" }, title: "FAQs" };

export default async function FaqPage() {
  const [faqs, text] = await Promise.all([getFaqs(), getFaqText()]);
  return (
    <div className="-mt-[72px]">
      <PageHero
        pageKey="faq"
        title="Frequently Asked Questions"
        subtitle="The What, Why, and How"
        crumbs={[{ label: "About us", href: "/our-story" }, { label: "FAQs" }]}
      />
      <FaqBrowser items={faqs} heading={text.heading} intro={text.intro} />
    </div>
  );
}
