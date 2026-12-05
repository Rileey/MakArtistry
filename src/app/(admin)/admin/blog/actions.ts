"use server";

import { formAction } from "@/lib/admin/form-action";
import { FormError } from "@/lib/form-error";
import { BlogPostStatus, type Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requestAuditMetadata } from "@/lib/audit";
import { requirePermission } from "@/lib/auth/dal";
import { blogBodySchema, docHasContent, docImages, toArticleDoc } from "@/lib/blog-body";
import { prisma } from "@/lib/db";

const postSchema = z.object({ id: z.string().cuid().optional().or(z.literal("")), slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(180), title: z.string().trim().min(2).max(220), subtitle: z.string().trim().max(250), excerpt: z.string().trim().min(20).max(500), coverMediaId: z.string().cuid().optional().or(z.literal("")), coverAlt: z.string().trim().max(300), categoryId: z.string().cuid(), authorId: z.string().cuid(), featured: z.boolean(), seoTitle: z.string().trim().max(180), seoDescription: z.string().trim().max(320), scheduledAt: z.string().optional(), intent: z.enum(["draft", "publish", "schedule", "archive"]) });

export async function saveBlogPost(formData: FormData) {
  return formAction(() => writeSaveBlogPost(formData));
}

async function writeSaveBlogPost(formData: FormData) {
  const parsed = postSchema.parse({ id: formData.get("id") ?? "", slug: formData.get("slug"), title: formData.get("title"), subtitle: formData.get("subtitle") ?? "", excerpt: formData.get("excerpt"), coverMediaId: formData.get("coverMediaId") ?? "", coverAlt: formData.get("coverAlt") ?? "", categoryId: formData.get("categoryId"), authorId: formData.get("authorId"), featured: formData.get("featured") === "on", seoTitle: formData.get("seoTitle") ?? "", seoDescription: formData.get("seoDescription") ?? "", scheduledAt: String(formData.get("scheduledAt") ?? ""), intent: formData.get("intent") });
  const principal = await requirePermission(parsed.id ? "blog.update" : "blog.create");
  if (parsed.intent === "publish" || parsed.intent === "schedule") await requirePermission("blog.publish");
  if (parsed.intent === "archive") await requirePermission("blog.archive");
  const body = blogBodySchema.parse(JSON.parse(z.string().parse(formData.get("bodyJson"))));
  if ((parsed.intent === "publish" || parsed.intent === "schedule") && !docHasContent(toArticleDoc(body))) throw new FormError("Published and scheduled posts need a body.");
  const scheduledAt = parsed.scheduledAt ? new Date(parsed.scheduledAt) : null;
  if (parsed.intent === "schedule" && (!scheduledAt || Number.isNaN(scheduledAt.getTime()) || scheduledAt <= new Date())) throw new FormError("Scheduled posts need a valid future date.");
  if ((parsed.intent === "publish" || parsed.intent === "schedule") && (!parsed.coverMediaId || !parsed.coverAlt)) throw new FormError("Published and scheduled posts require a cover image and alt text.");
  const [author, category, cover] = await Promise.all([prisma.user.findFirst({ where: { id: parsed.authorId, userType: "STAFF", status: "ACTIVE" } }), prisma.blogCategory.findFirst({ where: { id: parsed.categoryId, status: "ACTIVE" } }), parsed.coverMediaId ? prisma.mediaAsset.findFirst({ where: { id: parsed.coverMediaId, kind: "IMAGE" } }) : null]);
  if (!author || !category || (parsed.coverMediaId && !cover)) throw new FormError("The selected author, category, or cover image is invalid.");
  const current = parsed.id ? await prisma.blogPost.findUniqueOrThrow({ where: { id: parsed.id } }) : null;
  // Images already in the post stay. A new one must be in the media library, so the article never shows a file from elsewhere.
  const before = new Set(current ? docImages(toArticleDoc(current.body)) : []);
  const added = [...new Set(docImages(toArticleDoc(body)))].filter((src) => !before.has(src) && !src.startsWith("/images/"));
  if (added.length && new Set((await prisma.mediaAsset.findMany({ where: { secureUrl: { in: added }, kind: "IMAGE" }, select: { secureUrl: true } })).map(({ secureUrl }) => secureUrl)).size !== added.length) throw new FormError("One or more images in the article are no longer in the media library. Add them again.");
  if ((current?.status === "PUBLISHED" || current?.status === "SCHEDULED") && parsed.intent === "draft") await requirePermission("blog.publish");
  if (current?.status === "PUBLISHED" && current.slug !== parsed.slug) throw new FormError("Published post slugs cannot change until the post is unpublished.");
  const status: BlogPostStatus = parsed.intent === "archive" ? "ARCHIVED" : parsed.intent === "publish" ? "PUBLISHED" : parsed.intent === "schedule" ? "SCHEDULED" : "DRAFT";
  const payload = { slug: parsed.slug, title: parsed.title, subtitle: parsed.subtitle || null, excerpt: parsed.excerpt, body: body as unknown as Prisma.InputJsonValue, coverMediaId: parsed.coverMediaId || null, coverAlt: parsed.coverAlt, categoryId: parsed.categoryId, authorId: parsed.authorId, featured: parsed.featured, seoTitle: parsed.seoTitle || null, seoDescription: parsed.seoDescription || null, status, scheduledAt: status === "SCHEDULED" ? scheduledAt : null, publishedAt: status === "PUBLISHED" ? (current?.publishedAt ?? new Date()) : null };
  const metadata = await requestAuditMetadata();
  const post = await prisma.$transaction(async (tx) => { if (current) await tx.blogRevision.create({ data: { postId: current.id, authorId: principal.id, title: current.title, excerpt: current.excerpt, body: current.body as unknown as Prisma.InputJsonValue } }); const saved = current ? await tx.blogPost.update({ where: { id: current.id }, data: payload }) : await tx.blogPost.create({ data: payload }); await tx.auditLog.create({ data: { actorId: principal.id, action: current ? `blog.${status.toLowerCase()}` : "blog.created", entityType: "BlogPost", entityId: saved.id, beforeData: current ? { slug: current.slug, title: current.title, status: current.status } : undefined, afterData: { slug: saved.slug, title: saved.title, status: saved.status }, ...metadata } }); return saved; });
  revalidatePath("/"); revalidatePath("/blog"); revalidatePath(`/blog/${post.slug}`); revalidatePath("/admin/blog");
  redirect(`/admin/blog/${post.id}`);
}

export async function deleteBlogPost(formData: FormData) {
  const principal = await requirePermission("blog.delete");
  const id = z.string().cuid().parse(formData.get("id"));
  const post = await prisma.blogPost.findUniqueOrThrow({ where: { id } });
  if (post.status !== "ARCHIVED") throw new FormError("Only archived database posts can be permanently deleted.");
  const metadata = await requestAuditMetadata();
  await prisma.$transaction(async (tx) => { await tx.blogPost.delete({ where: { id } }); await tx.auditLog.create({ data: { actorId: principal.id, action: "blog.deleted", entityType: "BlogPost", entityId: id, beforeData: { slug: post.slug, title: post.title, status: post.status }, ...metadata } }); });
  revalidatePath("/blog"); revalidatePath("/admin/blog"); redirect("/admin/blog");
}

export async function saveBlogCategory(formData: FormData) {
  return formAction(() => writeSaveBlogCategory(formData));
}

async function writeSaveBlogCategory(formData: FormData) {
  const principal = await requirePermission("blog.update");
  const parsed = z.object({ name: z.string().trim().min(2).max(120), slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/) }).parse({ name: formData.get("name"), slug: formData.get("slug") });
  const metadata = await requestAuditMetadata();
  const category = await prisma.blogCategory.create({ data: { ...parsed, sortOrder: await prisma.blogCategory.count() } });
  await prisma.auditLog.create({ data: { actorId: principal.id, action: "blog_category.created", entityType: "BlogCategory", entityId: category.id, afterData: parsed, ...metadata } });
  revalidatePath("/admin/blog");
}
