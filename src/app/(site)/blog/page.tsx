import type { Metadata } from "next";
import Image from "next/image";
import { PublicEditLink } from "@/components/admin/PublicEditControls";
import { BlogList } from "@/components/blog/BlogList";
import { hardcodedBlogCategories } from "@/lib/data/blog";
import { getBlogText } from "@/lib/repositories/content";
import { getPublicBlogCards } from "@/lib/repositories/blog";
import { getPageHeader } from "@/lib/repositories/site-content";

export const metadata: Metadata = { alternates: { canonical: "/blog" }, title: "Inside Our Mind" };

export default async function BlogPage() {
  const [posts, managedHeader, text] = await Promise.all([
    getPublicBlogCards(),
    getPageHeader("blog"),
    getBlogText(),
  ]);
  const categories = [
    "All Posts",
    ...new Set([
      ...hardcodedBlogCategories.slice(1),
      ...posts.map(({ category }) => category),
    ]),
  ];

  return (
    <div>
      <section className="relative flex min-h-[340px] items-end overflow-hidden bg-charcoal px-5 pb-12 pt-28 text-canvas md:px-8 lg:px-12">
        <PublicEditLink
          capability="siteContent"
          href={managedHeader?.adminEditHref ?? "/admin/site-content#page-header-blog"}
          label="Edit blog page header"
          className="absolute right-5 top-20 md:right-8"
        />
        <Image
          src={managedHeader?.image ?? "/images/sec1b.png"}
          alt={managedHeader?.alt ?? ""}
          fill
          priority
          sizes="100vw"
          className="object-cover"
          style={{
            objectPosition: `${managedHeader?.focalX ?? 50}% ${managedHeader?.focalY ?? 50}%`,
            opacity: managedHeader ? 1 : 0.35,
          }}
        />
        <div
          className="absolute inset-0 bg-charcoal"
          style={{ opacity: (managedHeader?.overlay ?? 55) / 100 }}
        />
        <div className="relative mx-auto w-full max-w-[1240px]">
          <p className="text-xs uppercase tracking-[0.18em] text-canvas/70">Blog</p>
          <h1 className="mt-3 font-display text-4xl font-medium leading-none md:text-5xl lg:text-6xl">
            {managedHeader?.title ?? "Inside Our Mind"}
          </h1>
          <p className="mt-3 max-w-xl text-sm text-canvas/85 md:text-base">
            {managedHeader?.subtitle ?? "The Designer's Diary: Our adventures in the world of print and pixels."}
          </p>
        </div>
      </section>
      <BlogList posts={posts} categories={categories} heading={text.listHeading} />
    </div>
  );
}
