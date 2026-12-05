"use client";

import { useMemo, useState } from "react";
import { AdminForm, SubmitButton } from "@/components/admin/AdminFormControls";
import type { FormResult } from "@/lib/admin/form-action";
import { FormActionBar, adminButtonClass, adminCheckRowClass, adminDangerButtonClass, adminInputClass, adminLabelClass, adminPanelClass, adminPanelTitleClass, adminSecondaryButtonClass } from "@/components/admin/AdminUI";
import { ImagePicker, type PickerMedia } from "@/components/admin/ImagePicker";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { docHasContent, emptyDoc, toArticleDoc } from "@/lib/blog-body";
import { BUILT_IN_LIBRARIES } from "@/lib/media-libraries";
import { slugify } from "@/lib/slug";

type InitialPost = { id: string; slug: string; title: string; subtitle: string | null; excerpt: string; body: unknown; coverMediaId: string | null; coverAlt: string; categoryId: string; authorId: string; featured: boolean; seoTitle: string | null; seoDescription: string | null; scheduledAt: Date | null; status: string };
type Option = { id: string; name: string };
type Author = { id: string; name: string | null; email: string };

const field = `mt-1.5 ${adminInputClass}`;

export function BlogPostForm({ action, post, categories, authors, media, canPublish, canArchive }: { action: (formData: FormData) => Promise<FormResult>; post?: InitialPost; categories: Option[]; authors: Author[]; media: PickerMedia[]; canPublish: boolean; canArchive: boolean }) {
  const [title, setTitle] = useState(post?.title ?? "");
  const [initialDoc] = useState(() => (post ? toArticleDoc(post.body, post.subtitle) : emptyDoc()));
  const [doc, setDoc] = useState(initialDoc);
  const suggestedSlug = useMemo(() => slugify(title), [title]);
  const hasBody = docHasContent(doc);
  const showDraft = !post || (post.status !== "PUBLISHED" && post.status !== "SCHEDULED") || canPublish;

  return (
    <AdminForm action={action} className="space-y-6">
      <input type="hidden" name="id" value={post?.id ?? ""} />
      <input type="hidden" name="bodyJson" value={JSON.stringify({ version: 2, doc })} />

      <section className={`${adminPanelClass} space-y-4 p-5`}>
        <label className={adminLabelClass}>Title
          <input name="title" value={title} onChange={(event) => setTitle(event.target.value)} required className={`${field} font-display text-xl! font-semibold`} />
        </label>
        <div>
          <p className={`${adminLabelClass} mb-1.5`}>Body</p>
          <RichTextEditor label="Article body" initialDoc={initialDoc} onChange={setDoc} images={{ media, library: "Blog", uploadFolder: BUILT_IN_LIBRARIES.blog }} />
        </div>
      </section>

      <section className={`${adminPanelClass} p-5`}>
        <h2 className={adminPanelTitleClass}>Cover image</h2>
        <p className="mb-4 mt-0.5 text-xs text-ink-soft">Choose from the media library.</p>
        <ImagePicker name="coverMediaId" label="Cover image" library="Blog" eager media={media} selected={post?.coverMediaId ? [post.coverMediaId] : []} />
        <label className={`mt-4 ${adminLabelClass}`}>Cover alt text<input name="coverAlt" defaultValue={post?.coverAlt ?? ""} className={field} /></label>
      </section>

      <section className={`${adminPanelClass} p-5`}>
        <h2 className={adminPanelTitleClass}>Listing and publishing</h2>
        <label className={`mt-4 ${adminLabelClass}`}>Excerpt<textarea name="excerpt" defaultValue={post?.excerpt} rows={2} required maxLength={500} className={field} /></label>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className={adminLabelClass}>Slug<input name="slug" defaultValue={post?.slug ?? suggestedSlug} placeholder={suggestedSlug} required className={field} /></label>
          <label className={adminLabelClass}>Category
            <select name="categoryId" defaultValue={post?.categoryId} required className={field}>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </label>
          <label className={adminLabelClass}>Author
            <select name="authorId" defaultValue={post?.authorId ?? authors[0]?.id} required className={field}>
              {authors.map((author) => <option key={author.id} value={author.id}>{author.name ?? author.email}</option>)}
            </select>
          </label>
          <label className={adminLabelClass}>Publish date and time<input name="scheduledAt" type="datetime-local" defaultValue={post?.scheduledAt ? new Date(post.scheduledAt.getTime() - post.scheduledAt.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ""} className={field} /></label>
          <label className={adminLabelClass}>SEO title<input name="seoTitle" defaultValue={post?.seoTitle ?? ""} className={field} /></label>
          <label className={adminLabelClass}>SEO description<input name="seoDescription" defaultValue={post?.seoDescription ?? ""} className={field} /></label>
          <label className={`${adminCheckRowClass} items-center sm:col-span-2`}><input name="featured" type="checkbox" defaultChecked={post?.featured} /> Feature on the blog and homepage</label>
        </div>
      </section>

      <FormActionBar>
        {canPublish && <SubmitButton name="intent" value="publish" pendingLabel="Publishing…" disabled={!hasBody} className={adminButtonClass}>Save and publish</SubmitButton>}
        {showDraft && <SubmitButton name="intent" value="draft" className={canPublish ? adminSecondaryButtonClass : adminButtonClass}>Save draft</SubmitButton>}
        {canPublish && <SubmitButton name="intent" value="schedule" pendingLabel="Scheduling…" disabled={!hasBody} className={adminSecondaryButtonClass}>Schedule</SubmitButton>}
        {canPublish && !hasBody && <p className="text-[13px] text-ink-soft">Add some text to publish.</p>}
        {post && canArchive && <SubmitButton name="intent" value="archive" pendingLabel="Archiving…" className={`ml-auto ${adminDangerButtonClass}`}>Archive</SubmitButton>}
      </FormActionBar>
    </AdminForm>
  );
}
