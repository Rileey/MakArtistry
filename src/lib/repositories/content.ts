import "server-only";
import { reportFallback } from "@/lib/database-fallback";
import { cache } from "react";
import { toFaq, type SavedFaq } from "@/lib/faq";
import { databaseConfigured, prisma } from "@/lib/db";
import { defaultBlogText, defaultClientLogos, defaultContactText, defaultDigitalCards, defaultFaqText, defaultFaqs, defaultHomeText, defaultInspiredText, defaultLegal, defaultOurStory, defaultPortfolio, defaultDigitalIllustrationText, defaultDigitalProductText, defaultProductPageText, defaultShopText, defaultSiteDetails, defaultTeam, defaultTestimonials, defaultValues, type ClientLogo, type DigitalCard, type FaqItem, type LegalContent, type OurStoryContent, type PortfolioEntry, type SiteDetails, type TeamMember, type TestimonialItem, type ValueItem } from "@/lib/data/content-defaults";


// A collection with any rows belongs to the database, so hiding every item really hides them.
async function loadCollection<T>(collection: string, defaults: T[]): Promise<T[]> {
  if (!databaseConfigured()) return defaults;
  try {
    const rows = await collectionRows(collection);
    if (rows.length === 0) return defaults;
    return rows.filter(({ enabled }) => enabled).map((row) => ({ ...(row.data as T), id: row.id }));
  } catch (error) {
    reportFallback(`the ${collection} list`, error);
    return defaults;
  }
}

// Every read shares one copy per request, because the layout and pages ask for the same rows.
const collectionRows = cache((collection: string) => prisma.contentItem.findMany({ where: { collection }, orderBy: { sortOrder: "asc" } }));
const pageRow = cache((key: string) => prisma.contentItem.findUnique({ where: { collection_key: { collection: "page", key } } }));

async function loadPage<T>(key: string, fallback: T): Promise<T> {
  if (!databaseConfigured()) return fallback;
  try {
    const row = await pageRow(key);
    return row ? { ...fallback, ...(row.data as T) } : fallback;
  } catch (error) {
    reportFallback(`the ${key} page text`, error);
    return fallback;
  }
}

export const getFaqs = async () => (await loadCollection<SavedFaq>("faq", defaultFaqs)).map(toFaq);
export const getTestimonials = () => loadCollection<TestimonialItem>("testimonial", defaultTestimonials);
export const getPortfolio = () => loadCollection<PortfolioEntry>("portfolio", defaultPortfolio);
export const getDigitalCards = () => loadCollection<DigitalCard>("digital-card", defaultDigitalCards);
export const getValues = () => loadCollection<ValueItem>("value", defaultValues);
export const getClientLogos = async () => (await loadCollection<ClientLogo>("client-logo", defaultClientLogos)).map((logo) => ({ ...logo, className: logo.className || "h-12 md:h-14" }));
export const getProductPageText = () => loadPage("product-page", defaultProductPageText);
export const getDigitalProductText = () => loadPage("digital-product", defaultDigitalProductText);
export const getDigitalIllustrationText = () => loadPage("digital-illustration", defaultDigitalIllustrationText);
export const getHomeText = () => loadPage("home", defaultHomeText);
export const getShopText = () => loadPage("shop", defaultShopText);
export const getInspiredText = () => loadPage("get-inspired", defaultInspiredText);
export const getFaqText = () => loadPage("faq", defaultFaqText);
export const getBlogText = () => loadPage("blog", defaultBlogText);
export const getContactText = () => loadPage("contact", defaultContactText);
export const getSiteDetails = () => loadPage<SiteDetails>("site-details", defaultSiteDetails);
export const getTeam = () => loadCollection<TeamMember>("team", defaultTeam);
export const getLegalPage = (key: string) => loadPage<LegalContent>(key, defaultLegal[key]);
export const getOurStory = () => loadPage<OurStoryContent>("our-story", defaultOurStory);
export const homeFaqs = (faqs: FaqItem[]) => faqs.filter(({ showOnHome }) => showOnHome).sort((a, b) => a.homeOrder - b.homeOrder);
