import { notFound } from "next/navigation";
import { AdminPageHeader, Panel, adminDangerButtonClass, adminPanelClass } from "@/components/admin/AdminUI";
import { ConfirmButton } from "@/components/admin/AdminFormControls";
import { BlogPostForm } from "@/components/admin/BlogPostForm";
import { hasPermission, requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { deleteBlogPost, saveBlogPost } from "../actions";

export default async function EditBlogPostPage({ params }: { params: Promise<{ id: string }> }) {
  const principal = await requirePermission("blog.view");
  const id = (await params).id;
  const [post, categories, authors, media] = await Promise.all([prisma.blogPost.findUnique({ where: { id } }), prisma.blogCategory.findMany({ where: { status: "ACTIVE" }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }), prisma.user.findMany({ where: { userType: "STAFF", status: "ACTIVE" }, orderBy: { name: "asc" }, select: { id: true, name: true, email: true } }), prisma.mediaAsset.findMany({ where: { kind: "IMAGE", folder: "makartistry/blog" }, orderBy: { createdAt: "desc" }, select: { id: true, altText: true, secureUrl: true } })]);
  if (!post) notFound();
  return (
    <div>
      <AdminPageHeader title={post.title} description={`/${post.slug}`} status={post.status} back={{ href: "/admin/blog", label: "Blog" }} secondaryAction={{ href: `/admin/blog/${post.id}/preview`, label: "Preview" }} />
      {hasPermission(principal, "blog.update") ? <BlogPostForm action={saveBlogPost} post={post} categories={categories} authors={authors} media={media} canPublish={hasPermission(principal, "blog.publish")} canArchive={hasPermission(principal, "blog.archive")} /> : <p className={`${adminPanelClass} p-6 text-sm text-ink-soft`}>You have read-only blog access.</p>}
      {hasPermission(principal, "blog.delete") && post.status === "ARCHIVED" && (
        <Panel title="Delete post" className="mt-6">
          <form action={deleteBlogPost} className="flex flex-wrap items-center justify-between gap-3">
            <input type="hidden" name="id" value={post.id} />
            <p className="text-sm text-ink-soft">This cannot be undone. It removes only the archived database post.</p>
            <ConfirmButton confirmTitle={`Delete ${post.title}?`} confirmText="This permanently removes the article from your blog. You can’t undo this." className={adminDangerButtonClass}>Delete permanently</ConfirmButton>
          </form>
        </Panel>
      )}
    </div>
  );
}
