import { ChevronDown, Newspaper } from "lucide-react";
import Link from "next/link";
import { AdminPageHeader, DataTable, DataTableHead, EmptyState, Panel, StatusPill, adminButtonClass, adminInputClass, adminLabelClass, adminPanelClass, tableCellClass, tableRowClass, tableRowLinkClass } from "@/components/admin/AdminUI";
import { AdminForm, SubmitButton } from "@/components/admin/AdminFormControls";
import { formatDate } from "@/lib/admin/format";
import { hasPermission, requirePermission } from "@/lib/auth/dal";
import { hardcodedBlogCards } from "@/lib/data/blog";
import { prisma } from "@/lib/db";
import { saveBlogCategory } from "./actions";

export default async function AdminBlogPage() {
  const principal = await requirePermission("blog.view");
  const [posts, categories] = await Promise.all([prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" }, include: { category: true, author: { select: { name: true, email: true } } } }), prisma.blogCategory.findMany({ where: { status: "ACTIVE" }, orderBy: { sortOrder: "asc" } })]);
  const databaseSlugs = new Set(posts.map(({ slug }) => slug));
  const sourcePosts = hardcodedBlogCards.filter(({ id }) => !databaseSlugs.has(id));
  return (
    <div>
      <AdminPageHeader title="Blog" description="Draft, preview, schedule and publish articles." action={hasPermission(principal, "blog.create") ? { href: "/admin/blog/new", label: "New post" } : undefined} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="space-y-4">
          <div className={adminPanelClass}>
            {posts.length ? (
              <DataTable>
                <DataTableHead columns={[{ label: "Post" }, { label: "Author", className: "hidden md:table-cell" }, { label: "Status" }, { label: "Updated", className: "hidden xl:table-cell" }]} />
                <tbody>
                  {posts.map((post) => (
                    <tr key={post.id} className={tableRowClass}>
                      <td className={tableCellClass}>
                        <Link href={`/admin/blog/${post.id}`} className={tableRowLinkClass}>{post.title}</Link>
                        <span className="block text-[13px] text-ink-soft">{post.category.name}</span>
                      </td>
                      <td className={`${tableCellClass} hidden text-ink-soft md:table-cell`}>{post.author.name ?? post.author.email}</td>
                      <td className={tableCellClass}><StatusPill status={post.status} /></td>
                      <td className={`${tableCellClass} hidden whitespace-nowrap text-ink-soft xl:table-cell`}>{formatDate(post.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            ) : <EmptyState icon={Newspaper} title="No database posts yet" description="The source-code posts listed below stay live until you publish replacements." />}
          </div>
          {sourcePosts.length > 0 && (
          <details className={`admin-disclosure ${adminPanelClass}`}>
            <summary className="flex items-center justify-between gap-3 px-5 py-3.5 text-sm">
              <span><span className="font-medium">{sourcePosts.length} posts still live from source code</span><span className="block text-[13px] text-ink-soft">They stay public until the database import is verified.</span></span>
              <ChevronDown className="admin-chevron size-4 shrink-0 text-ink-soft" aria-hidden="true" />
            </summary>
            <div className="border-t border-line px-5 py-4 text-sm">
              <p className="text-ink-soft">These posts and their images have not been removed. Remove them only after the import, user flow, stored images, cache behaviour, authorization and audit coverage are verified.</p>
              <ul className="mt-3 space-y-1.5">
                {sourcePosts.map((post) => <li key={post.id} className="flex justify-between gap-4"><span>{post.title}</span><span className="shrink-0 text-[13px] text-ink-soft">{post.id === "the-idea-of-handmade" ? "Listing body needs reconciling" : "Full article kept"}</span></li>)}
              </ul>
            </div>
          </details>
          )}
        </div>
        <aside>
          <Panel title="Categories">
            <ul className="space-y-1.5 text-sm">
              {categories.map((category) => <li key={category.id}>{category.name}</li>)}
            </ul>
            {hasPermission(principal, "blog.update") && (
              <AdminForm action={saveBlogCategory} className="mt-4 space-y-3 border-t border-line pt-4">
                <label className={adminLabelClass}>Name<input name="name" required className={`mt-1.5 ${adminInputClass}`} /></label>
                <label className={adminLabelClass}>Slug<input name="slug" required className={`mt-1.5 ${adminInputClass}`} /></label>
                <SubmitButton className={adminButtonClass} pendingLabel="Adding…">Add category</SubmitButton>
              </AdminForm>
            )}
          </Panel>
        </aside>
      </div>
    </div>
  );
}
