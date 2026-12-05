import "server-only";
import { reportFallback } from "@/lib/database-fallback";
import { cache } from "react";
import { legacyBodyDetails, readTimeLabel, toArticleDoc } from "@/lib/blog-body";
import { databaseConfigured, prisma } from "@/lib/db";
import { hardcodedBlogArticles, hardcodedBlogCards, type BlogArticle } from "@/lib/data/blog";

function ageLabel(date: Date | null) { if (!date) return "Recently"; const days = Math.max(0, Math.floor((Date.now() - date.getTime()) / 86_400_000)); if (days < 1) return "Today"; if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`; const months = Math.floor(days / 30); return `${months} month${months === 1 ? "" : "s"} ago`; }
function editableFallbackCards() { return hardcodedBlogCards.map((post) => ({ ...post, adminEditHref: `/admin/blog/new?source=${encodeURIComponent(post.id)}` })); }

export const getPublicBlogCards = cache(async () => {
  const fallbackCards = editableFallbackCards();
  if (!databaseConfigured()) return fallbackCards;
  try {
    const now = new Date();
    const posts = await prisma.blogPost.findMany({ where: { OR: [{ status: "PUBLISHED", publishedAt: { lte: now } }, { status: "SCHEDULED", scheduledAt: { lte: now } }] }, orderBy: [{ featured: "desc" }, { publishedAt: "desc" }], include: { category: true, coverMedia: true } });
    const databaseCards = posts.map((post) => ({ id: post.slug, title: post.title, category: post.category.name, age: ageLabel(post.publishedAt ?? post.scheduledAt), image: post.coverMedia?.secureUrl ?? "/images/sec1b.png", excerpt: post.excerpt, featured: post.featured, adminEditHref: `/admin/blog/${post.id}` }));
    const knownPosts = await prisma.blogPost.findMany({ select: { slug: true } });
    const databaseSlugs = new Set(knownPosts.map(({ slug }) => slug));
    return [...databaseCards, ...fallbackCards.filter(({ id }) => !databaseSlugs.has(id))];
  } catch (error) { reportFallback("the blog list", error); return fallbackCards; }
});

export const getPublicBlogArticle = cache(async (slug: string): Promise<BlogArticle | undefined> => {
  if (databaseConfigured()) {
    try {
      const now = new Date();
      const post = await prisma.blogPost.findFirst({ where: { slug, OR: [{ status: "PUBLISHED", publishedAt: { lte: now } }, { status: "SCHEDULED", scheduledAt: { lte: now } }] }, include: { category: true, coverMedia: true, author: { select: { name: true, image: true } } } });
      if (post) { const doc = toArticleDoc(post.body); const legacy = legacyBodyDetails(post.body); return { adminEditHref: `/admin/blog/${post.id}`, slug: post.slug, title: post.title, subtitle: post.subtitle ?? undefined, category: post.category.name, image: post.coverMedia?.secureUrl ?? "/images/sec1b.png", coverAlt: post.coverAlt, readTime: legacy?.readTime ?? readTimeLabel(doc), intro: legacy ? legacy.intro : post.excerpt, sections: [], doc, author: { name: post.author.name ?? "Mak Artistry", image: post.author.image ?? undefined }, publishedLabel: `Published ${ageLabel(post.publishedAt ?? post.scheduledAt)}`, publishedAt: (post.publishedAt ?? post.scheduledAt)?.toISOString(), updatedAt: post.updatedAt.toISOString() }; }
    } catch (error) { reportFallback("a blog article", error); }
  }
  const fallback = hardcodedBlogArticles.find((post) => post.slug === slug);
  return fallback ? { ...fallback, adminEditHref: `/admin/blog/new?source=${encodeURIComponent(slug)}` } : undefined;
});
