import "server-only";
import { reportFallback } from "@/lib/database-fallback";
import { cache } from "react";
import { databaseConfigured, prisma } from "@/lib/db";
import { defaultHeroSlides } from "@/lib/data/site-content";


export const getHomeHeroSlides = cache(async () => {
  const fallback = defaultHeroSlides.map((slide, index) => ({ ...slide, adminEditHref: `/admin/site-content?sourceSlide=${index}#hero-slide-new` }));
  if (!databaseConfigured()) return fallback;
  try { const slides = await prisma.homeHeroSlide.findMany({ where: { enabled: true }, orderBy: { sortOrder: "asc" }, include: { image: true } }); return slides.length ? slides.map((slide) => ({ image: slide.image.secureUrl, alt: slide.altText, title: slide.title, subtitle: slide.subtitle ?? "", description: slide.description ?? "", focalX: slide.focalX, focalY: slide.focalY, overlay: slide.overlay, adminEditHref: `/admin/site-content#hero-slide-${slide.id}` })) : fallback; } catch (error) { reportFallback("the home slides", error); return fallback; }
});

export const getPageHeader = cache(async (pageKey: string) => {
  if (!databaseConfigured()) return null;
  try { const header = await prisma.pageHeader.findUnique({ where: { pageKey }, include: { image: true } }); return header ? { image: header.image.secureUrl, alt: header.altText, title: header.title, subtitle: header.subtitle, focalX: header.focalX, focalY: header.focalY, overlay: header.overlay, adminEditHref: `/admin/site-content#page-header-${pageKey}` } : null; } catch (error) { reportFallback(`the ${pageKey} page header`, error); return null; }
});
