import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { articleSchema, breadcrumbSchema } from "@/lib/seo";
import Image from "next/image";
import Link from "next/link";
import { Clock, Link2 } from "lucide-react";
import { notFound } from "next/navigation";
import { PublicEditLink } from "@/components/admin/PublicEditControls";
import { ArticleBody } from "@/components/blog/ArticleBody";
import { legacyToDoc } from "@/lib/blog-body";
import { hardcodedBlogArticles } from "@/lib/data/blog";
import { getPublicBlogArticle } from "@/lib/repositories/blog";

export function generateStaticParams() {
  return hardcodedBlogArticles.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const post = await getPublicBlogArticle((await params).slug);
  if (!post) return { title: "Blog" };
  const image = post.image.startsWith("http") ? post.image : undefined;
  return {
    title: post.title,
    description: post.intro || undefined,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.intro || undefined,
      url: `/blog/${post.slug}`,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: [post.author.name],
      images: image ? [{ url: image, alt: post.coverAlt }] : undefined,
    },
    twitter: { card: "summary_large_image", title: post.title, description: post.intro || undefined, images: image ? [image] : undefined },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const post = await getPublicBlogArticle((await params).slug);
  if (!post) notFound();

  return (
    <article className="mak-art-bg relative px-5 py-10 md:px-8 md:py-14">
      {/* Marks the page as an article so it can surface with its date and author. */}
      <JsonLd
        data={[
          articleSchema({ slug: post.slug, title: post.title, excerpt: post.intro, cover: post.image.startsWith("http") ? post.image : null, publishedAt: post.publishedAt, updatedAt: post.updatedAt, author: post.author.name }),
          breadcrumbSchema([{ name: "Blog", href: "/blog" }, { name: post.title }]),
        ]}
      />
      <PublicEditLink
        capability={post.adminEditHref?.includes("/new") ? "blogCreate" : "blogUpdate"}
        href={post.adminEditHref ?? "/admin/blog"}
        label={`Edit ${post.title}`}
        className="fixed right-5 top-24 md:right-8"
      />
      <div className="mx-auto flex max-w-7xl flex-col gap-8">
        <nav className="text-xs text-ink-soft">
          <Link href="/" className="hover:text-mauve">Home</Link>
          <span className="mx-2 text-mauve-soft">/</span>
          <Link href="/blog" className="hover:text-mauve">Blog</Link>
          <span className="mx-2 text-mauve-soft">/</span>
          <span className="text-ink-muted">{post.title}</span>
        </nav>
        <header className="flex flex-col gap-4">
          <span className="w-fit rounded-full bg-mauve-pale/60 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-ink">
            {post.category}
          </span>
          <div>
            <h1 className="font-display text-3xl font-medium leading-none tracking-tight text-ink md:text-4xl">
              {post.title}
            </h1>
            {post.subtitle && <p className="mt-2 text-base text-ink-soft md:text-lg">{post.subtitle}</p>}
          </div>
        </header>
        <div className="relative h-56 overflow-hidden rounded-lg sm:h-72 lg:h-96">
          <Image
            src={post.image}
            alt={post.coverAlt}
            fill
            priority
            sizes="(max-width: 1280px) 100vw, 1280px"
            className="object-cover"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-ink-soft">
          <div className="flex items-center gap-2">
            {post.author.image ? (
              <Image
                src={post.author.image}
                alt={post.author.name}
                width={30}
                height={30}
                className="size-[30px] rounded-full border border-line object-cover"
              />
            ) : (
              <span aria-hidden="true" className="flex size-[30px] items-center justify-center rounded-full bg-mauve-pale text-[11px] font-semibold text-mauve-deep">
                {post.author.name.charAt(0).toUpperCase()}
              </span>
            )}
            <span className="font-medium text-ink">{post.author.name}</span>
            <span className="h-1 w-1 rounded-full bg-ink-soft" />
            <span className="inline-flex items-center gap-1">
              {post.readTime}<Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
            </span>
            <span className="hidden h-1 w-1 rounded-full bg-ink-soft sm:block" />
            <span className="hidden italic text-mauve sm:inline">{post.publishedLabel}</span>
          </div>
          <button
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-mauve-pale/35 hover:text-mauve"
            aria-label="Copy article link"
          >
            <Link2 className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>
        <ArticleBody doc={post.doc ?? legacyToDoc(post)} className="mx-auto w-full max-w-4xl" />
      </div>
    </article>
  );
}
