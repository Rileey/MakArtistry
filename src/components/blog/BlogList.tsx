"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { PublicEditLink } from "@/components/admin/PublicEditControls";
import { CategoryTabs } from "@/components/shared/CategoryTabs";

type Post = {
  id: string;
  title: string;
  category: string;
  age: string;
  image: string;
  excerpt: string;
  featured?: boolean;
  adminEditHref?: string;
};

export function BlogList({
  posts,
  categories,
  heading,
}: {
  posts: Post[];
  categories: readonly string[];
  heading: string;
}) {
  const [active, setActive] = useState(categories[0]);

  const filtered = useMemo(() => {
    const matching = active === categories[0] ? posts : posts.filter((p) => p.category === active);
    return [...matching].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }, [active, categories, posts]);

  const regularCount = filtered.filter((post) => !post.featured).length;

  return (
    <section className="mak-art-bg px-5 py-16 md:px-8 md:py-20">
      <div className="mx-auto max-w-7xl">
        <div className="text-center">
          <h2 className="font-display text-2xl font-medium tracking-tight md:text-3xl lg:text-4xl">
            {heading}
          </h2>
          <CategoryTabs
            categories={categories}
            active={active}
            onChange={setActive}
            ariaLabel="Blog categories"
            className="mt-8"
          />
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-2">
          {filtered.map((post, index) => (
            <article
              id={post.id}
              key={post.id}
              className={`relative overflow-hidden rounded-lg border border-line bg-mauve-pale/20 transition-colors hover:bg-mauve-pale/30 ${
                post.featured || (index === filtered.length - 1 && regularCount % 2 === 1) ? "md:col-span-2" : ""
              }`}
            >
              <PublicEditLink
                capability={post.adminEditHref?.includes("/new") ? "blogCreate" : "blogUpdate"}
                href={post.adminEditHref ?? "/admin/blog"}
                label={`Edit ${post.title}`}
              />
              <div className={`grid h-full ${post.featured ? "md:grid-cols-[1.25fr_1fr]" : "grid-cols-[9rem_1fr] lg:grid-cols-[12rem_1fr]"}`}>
                <div className={`relative overflow-hidden ${post.featured ? "h-64 md:h-auto md:min-h-80" : "min-h-52"}`}>
                  <Image
                    src={post.image}
                    alt=""
                    fill
                    sizes={post.featured ? "(max-width: 768px) 100vw, 680px" : "192px"}
                    loading={post.featured ? "eager" : undefined}
                    className="object-cover transition-transform duration-700 hover:scale-[1.025]"
                  />
                </div>
                <div className={post.featured ? "p-4 md:p-8" : "p-4"}>
                  <BlogText post={post} />
                </div>
              </div>
            </article>
          ))}
        </div>

        {filtered.length === 0 && (
          <p className="mt-10 text-center text-sm text-ink-muted">
            No posts in this category yet.
          </p>
        )}
      </div>
    </section>
  );
}

function BlogText({ post }: { post: Post }) {
  return (
    <div className="flex h-full flex-col justify-between gap-4 text-ink">
      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-mauve">
          {post.category}
        </p>
        <h3 className="mt-2 font-display text-xl font-medium tracking-tight md:text-2xl">
          {post.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-soft">{post.excerpt}</p>
        <p className="mt-3 text-xs font-medium text-ink-muted">{post.age}</p>
      </div>
      <Link
        href={`/blog/${post.id}`}
        className="w-fit border-b-2 border-ink px-0 py-0.5 text-xs font-medium transition-colors hover:border-mauve hover:text-mauve"
      >
        Read Article
      </Link>
    </div>
  );
}
