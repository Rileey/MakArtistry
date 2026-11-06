import Image from "next/image";
import Link from "next/link";
import { PublicEditLink } from "@/components/admin/PublicEditControls";
import { getPublicBlogCards } from "@/lib/repositories/blog";

export async function FeaturedBlogPosts({ heading, intro }: { heading: string; intro: string }) {
  const posts = (await getPublicBlogCards())
    .filter((post) => post.id !== "the-idea-of-handmade")
    .slice(0, 2);

  return (
    <section className="mak-art-bg flex w-full items-center justify-center bg-canvas">
      <div className="relative z-10 flex h-fit w-full flex-col items-center justify-center gap-12 px-5 py-16 md:px-16 md:py-20">
        <div className="max-w-3xl text-center">
          <h2 className="font-display text-2xl font-medium leading-none tracking-tight text-ink md:text-3xl lg:text-4xl">
            {heading}
          </h2>
          <p className="mt-3 text-xs font-medium leading-5 text-ink-soft sm:text-sm lg:text-base xl:text-lg">
            {intro}
          </p>
        </div>
        <div className="flex h-fit w-full flex-col gap-8 md:h-96 md:flex-row md:gap-4">
          {posts.map((post, index) => (
            <article
              key={post.id}
              className={`group relative flex h-72 w-full items-end overflow-hidden rounded-lg bg-charcoal/40 p-4 text-canvas md:h-full lg:p-5 ${index === 0 ? "md:w-3/5" : "md:w-2/5"}`}
            >
              <PublicEditLink
                capability={post.adminEditHref?.includes("/new") ? "blogCreate" : "blogUpdate"}
                href={post.adminEditHref ?? "/admin/blog"}
                label={`Edit ${post.title}`}
              />
              <Image
                src={post.image}
                alt=""
                fill
                sizes={index === 0 ? "(max-width: 768px) 100vw, 60vw" : "(max-width: 768px) 100vw, 40vw"}
                className="object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.025]"
              />
              <div className="absolute inset-0 bg-charcoal/42 mix-blend-multiply" />
              <div className="relative z-10 flex max-w-md flex-col gap-5">
                <div className="flex flex-row items-center gap-2 text-xs font-medium">
                  <span className="rounded-full bg-canvas/70 px-2 py-1 font-semibold uppercase text-ink backdrop-blur-sm">{post.category}</span>
                  <span>{post.age}</span>
                </div>
                <h3 className="-mt-2 font-display text-xl font-medium leading-none tracking-tight md:text-2xl">{post.title}</h3>
                <Link href={`/blog/${post.id}`} className="w-fit border-b-2 border-canvas/90 px-0 py-1 text-xs font-medium transition-all duration-300 hover:scale-95 hover:border-canvas/70 hover:text-canvas/80 xl:text-sm">Read Post</Link>
              </div>
            </article>
          ))}
        </div>
        <Link href="/blog" className="w-fit border-b-2 border-ink px-0 py-1 text-xs font-medium text-ink transition-all duration-300 hover:scale-95 hover:border-mauve hover:text-mauve xl:text-sm">View All Posts</Link>
      </div>
    </section>
  );
}
