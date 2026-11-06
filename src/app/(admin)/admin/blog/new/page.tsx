import { redirect } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminUI";
import { BlogPostForm } from "@/components/admin/BlogPostForm";
import { requirePermission } from "@/lib/auth/dal";
import { hardcodedBlogArticles, hardcodedBlogCards } from "@/lib/data/blog";
import { prisma } from "@/lib/db";
import { saveBlogPost } from "../actions";

export default async function NewBlogPostPage({
  searchParams,
}: {
  searchParams: Promise<{ source?: string }>;
}) {
  const principal = await requirePermission("blog.create");
  const sourceSlug = (await searchParams).source;
  const sourceArticle = sourceSlug
    ? hardcodedBlogArticles.find((post) => post.slug === sourceSlug)
    : undefined;
  const sourceCard = sourceSlug
    ? hardcodedBlogCards.find((post) => post.id === sourceSlug)
    : undefined;

  const [categories, authors, media, existing] = await Promise.all([
    prisma.blogCategory.findMany({
      where: { status: "ACTIVE" },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true },
    }),
    prisma.user.findMany({
      where: { userType: "STAFF", status: "ACTIVE" },
      orderBy: { name: "asc" },
      select: { id: true, name: true, email: true },
    }),
    prisma.mediaAsset.findMany({
      where: { kind: "IMAGE", folder: "makartistry/blog" },
      orderBy: { createdAt: "desc" },
      select: { id: true, altText: true, secureUrl: true },
    }),
    sourceSlug
      ? prisma.blogPost.findUnique({ where: { slug: sourceSlug }, select: { id: true } })
      : null,
  ]);

  if (existing) redirect(`/admin/blog/${existing.id}`);

  const source = sourceArticle ?? sourceCard;
  const sourceCategory = source?.category;
  const sourceDraft = source
    ? {
        id: "",
        slug: sourceSlug ?? "",
        title: source.title,
        subtitle: sourceArticle?.subtitle ?? null,
        excerpt:
          sourceCard?.excerpt ??
          sourceArticle?.intro ??
          `Read ${source.title} from the Mak Artistry journal.`,
        body: {
          version: 1,
          intro: sourceArticle?.intro ?? sourceCard?.excerpt ?? "",
          sections: sourceArticle?.sections ?? [],
        },
        coverMediaId: null,
        coverAlt: sourceArticle?.coverAlt ?? source.title,
        categoryId:
          categories.find((category) => category.name === sourceCategory)?.id ??
          categories[0]?.id ??
          "",
        authorId: authors[0]?.id ?? "",
        featured: Boolean(sourceCard && "featured" in sourceCard && sourceCard.featured),
        seoTitle: null,
        seoDescription: null,
        scheduledAt: null,
        status: "DRAFT",
      }
    : undefined;

  return (
    <div>
      <AdminPageHeader
        back={{ href: "/admin/blog", label: "Blog" }}
        title={source ? `Edit ${source.title}` : "New blog post"}
        description={
          source
            ? "This hardcoded article has been copied into a new database draft. Choose its uploaded cover image and author, then save or publish it. The current article remains live until you publish this draft."
            : "Create a structured draft, then preview it before publishing or scheduling."
        }
      />
      <BlogPostForm
        action={saveBlogPost}
        post={sourceDraft}
        categories={categories}
        authors={authors}
        media={media}
        canPublish={principal.permissions.includes("blog.publish")}
        canArchive={false}
      />
    </div>
  );
}
