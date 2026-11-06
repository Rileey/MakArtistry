import Image from "next/image";
import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminUI";
import { requirePermission } from "@/lib/auth/dal";
import { ArticleBody } from "@/components/blog/ArticleBody";
import { toArticleDoc } from "@/lib/blog-body";
import { prisma } from "@/lib/db";

export default async function BlogPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("blog.view");
  const post = await prisma.blogPost.findUnique({ where: { id: (await params).id }, include: { category: true, author: true, coverMedia: true } });
  if (!post) notFound();
  const doc = toArticleDoc(post.body, post.subtitle);
  return <div><AdminPageHeader title="Draft preview" description={`${post.title} · only staff can see this`} back={{ href: `/admin/blog/${post.id}`, label: "Back to post" }} /><article className="mx-auto max-w-4xl overflow-hidden rounded-xl border border-line bg-white">{post.coverMedia && <div className="relative aspect-[16/8]"><Image src={post.coverMedia.secureUrl} alt={post.coverAlt} fill sizes="896px" loading="eager" className="object-cover" /></div>}<div className="p-6 sm:p-10"><p className="text-xs font-semibold uppercase tracking-widest text-mauve">{post.category.name}</p><h1 className="mt-3 font-display text-4xl font-semibold">{post.title}</h1><p className="mt-4 text-xs text-ink-soft">By {post.author.name ?? post.author.email}</p><ArticleBody doc={doc} className="mt-10" /></div></article></div>;
}
