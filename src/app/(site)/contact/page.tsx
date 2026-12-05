import type { Metadata } from "next";
import { ContactForm } from "@/components/forms/ContactForm";
import { PageHero } from "@/components/shared/PageHero";
import {
  ContactMailIcon,
  ContactMapIcon,
  ContactPhoneIcon,
} from "@/components/shared/GradientIcons";
import { CallToAction } from "@/components/home/CallToAction";
import { getContactText, getPortfolio, getSiteDetails } from "@/lib/repositories/content";

export const metadata: Metadata = { alternates: { canonical: "/contact" }, title: "Contact Us" };

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ portfolio?: string }> }) {
  const { portfolio } = await searchParams;
  const [text, site, projects] = await Promise.all([getContactText(), getSiteDetails(), portfolio ? getPortfolio() : []]);
  const project = projects.find(({ id }) => id === portfolio);
  const details = [
    { label: "Phone Number", value: site.phone, href: site.phoneLink, icon: ContactPhoneIcon },
    { label: "Email", value: site.email, href: `mailto:${site.email}`, icon: ContactMailIcon },
    { label: "Address", value: site.contactAddress, href: site.mapsUrl, icon: ContactMapIcon },
  ];
  return (
    <div className="-mt-[72px]">
      <PageHero
        pageKey="contact"
        title="Contact us"
        subtitle="Ready to create? We’re all ears (and eyes!)... And feet"
        crumbs={[{ label: "About us", href: "/our-story" }, { label: "Contact Us" }]}
      />

      <div className="relative h-min w-full overflow-hidden">
        <div
          className="relative z-10 mx-auto flex max-w-xl flex-col items-start gap-12 px-4 pb-7 pt-4 md:px-0 md:py-16 lg:py-24"
          id="contact-form"
        >
          <div className="flex flex-col items-center gap-2 self-stretch">
            <p className="text-center mt-4 font-body text-sm font-normal leading-tight text-ink-soft sm:text-sm lg:text-base xl:text-lg">
              {text.intro}
            </p>
          </div>
          <ContactForm about={project && { id: project.id, title: project.title, image: project.image }} />
        </div>
      </div>

      <div className="relative flex w-full items-center justify-center overflow-hidden py-8 lg:h-48 lg:py-0 xl:h-60">
        <div className="relative z-10 flex flex-col items-start gap-8 lg:flex-row lg:items-center lg:justify-center lg:gap-14">
          {details.map(({ label, value, href, icon: Icon }) => (
            <a key={label} className="flex flex-row gap-2 md:gap-4" href={href}>
              <div className="flex size-10 items-center justify-center rounded-full bg-blush/60 md:size-12 xl:size-16">
                <Icon className="size-4 md:size-5" />
              </div>
              <div className="flex flex-col items-start justify-between self-stretch">
                <p className="font-body text-xs font-[450] text-ink-soft md:text-sm xl:text-base">
                  {label}
                </p>
                <p className="font-display text-base font-[475] text-ink md:text-lg xl:text-2xl">
                  {value}
                </p>
              </div>
            </a>
          ))}
        </div>
      </div>
      <CallToAction 
        title={text.ctaTitle} 
        description={<><span className="font-body text-xs font-[450] text-ink-soft md:text-sm xl:text-base">{text.ctaLineOne} <span className="font-body text-xs font-[450] md:hidden text-ink-soft md:text-sm xl:text-base">{text.ctaLineTwo}</span></span> <br/><span className="font-body text-xs font-[450] hidden md:block text-ink-soft md:text-sm xl:text-base">{text.ctaLineTwo}</span></>} 
        link="/custom-order" 
        linkText={text.ctaButton} 
      />
    </div>
  );
}
