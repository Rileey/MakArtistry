"use server";

import { formAction } from "@/lib/admin/form-action";
import { FormError } from "@/lib/form-error";
import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requestAuditMetadata } from "@/lib/audit";
import { requirePermission } from "@/lib/auth/dal";
import { fieldsFor, getCollection, validateContent, type ContentCollection } from "@/lib/content/collections";
import { prisma } from "@/lib/db";

function collectionOr404(key: unknown) {
  const collection = getCollection(z.string().parse(key));
  if (!collection) throw new FormError("Unknown content type.");
  return collection;
}

function refresh(collection: ContentCollection) {
  if (collection.singleton) revalidatePath("/", "layout");
  for (const path of collection.paths) revalidatePath(path, path.includes("[") ? "page" : undefined);
  revalidatePath(`/admin/content/${collection.key}`);
}

export async function saveContentItem(formData: FormData) {
  return formAction(() => writeSaveContentItem(formData));
}

async function writeSaveContentItem(formData: FormData) {
  const principal = await requirePermission("site_content.update");
  const collection = collectionOr404(formData.get("collection"));
  const id = z.string().cuid().optional().or(z.literal("")).parse(formData.get("id") ?? "");
  const current = id ? await prisma.contentItem.findUniqueOrThrow({ where: { id } }) : null;
  if (current && current.collection !== collection.key) throw new FormError("That item belongs to another content type.");
  if (!current && collection.singleton) throw new FormError("Pages cannot be added.");
  const fields = fieldsFor(collection, current?.key);
  const existing = (current?.data ?? {}) as Record<string, unknown>;
  const raw: Record<string, unknown> = {};
  const sizes: Record<string, number> = {};
  for (const field of fields) {
    const value = formData.get(field.name);
    if (field.type === "checkbox") raw[field.name] = value === "on";
    else if (field.type === "multiselect") raw[field.name] = formData.getAll(field.name).map(String);
    else if (field.type === "rich") raw[field.name] = JSON.parse(z.string().parse(value));
    else if (field.type === "images") {
      const ids = formData.getAll(field.name).map(String);
      const media = await prisma.mediaAsset.findMany({ where: { id: { in: ids }, kind: "IMAGE" }, select: { id: true, secureUrl: true } });
      raw[field.name] = ids.map((mediaId) => media.find(({ id }) => id === mediaId)?.secureUrl).filter(Boolean);
    }
    else if (field.type === "image") {
      const media = value ? await prisma.mediaAsset.findFirst({ where: { id: String(value), kind: "IMAGE" } }) : null;
      raw[field.name] = media?.secureUrl ?? existing[field.name] ?? "";
      if (field.name === "image" && media?.width && media.height) Object.assign(sizes, { width: media.width, height: media.height });
    } else raw[field.name] = value ?? "";
  }
  // A field that replaced an older one takes over its value, so the old key goes.
  const previous = Object.fromEntries(Object.entries(existing).filter(([key]) => !fields.some(({ from }) => from === key)));
  const data = { ...previous, ...validateContent(fields, raw), ...(collection.key === "portfolio" ? { width: sizes.width ?? existing.width ?? 1200, height: sizes.height ?? existing.height ?? 1200 } : {}) };
  const enabled = collection.singleton ? true : formData.get("enabled") === "on";
  const metadata = await requestAuditMetadata();
  const saved = await prisma.$transaction(async (tx) => {
    const row = current
      ? await tx.contentItem.update({ where: { id: current.id }, data: { data: data as Prisma.InputJsonValue, enabled } })
      : await tx.contentItem.create({ data: { collection: collection.key, data: data as Prisma.InputJsonValue, enabled, sortOrder: await tx.contentItem.count({ where: { collection: collection.key } }) } });
    await tx.auditLog.create({ data: { actorId: principal.id, action: current ? "content.updated" : "content.created", entityType: "ContentItem", entityId: row.id, beforeData: current?.data as Prisma.InputJsonValue | undefined, afterData: data as Prisma.InputJsonValue, ...metadata } });
    return row;
  });
  refresh(collection);
  if (!current) redirect(`/admin/content/${collection.key}/${saved.id}`);
}

export async function moveContentItem(formData: FormData) {
  await requirePermission("site_content.update");
  const collection = collectionOr404(formData.get("collection"));
  const id = z.string().cuid().parse(formData.get("id"));
  const direction = z.enum(["up", "down"]).parse(formData.get("direction"));
  const rows = await prisma.contentItem.findMany({ where: { collection: collection.key }, orderBy: { sortOrder: "asc" }, select: { id: true } });
  const index = rows.findIndex((row) => row.id === id);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= rows.length) return;
  [rows[index], rows[target]] = [rows[target], rows[index]];
  await prisma.$transaction(rows.map((row, sortOrder) => prisma.contentItem.update({ where: { id: row.id }, data: { sortOrder } })));
  refresh(collection);
}

export async function deleteContentItem(formData: FormData) {
  const principal = await requirePermission("site_content.update");
  const collection = collectionOr404(formData.get("collection"));
  if (collection.singleton) throw new FormError("Pages cannot be deleted.");
  const id = z.string().cuid().parse(formData.get("id"));
  const current = await prisma.contentItem.findUniqueOrThrow({ where: { id } });
  const metadata = await requestAuditMetadata();
  await prisma.$transaction(async (tx) => {
    await tx.contentItem.delete({ where: { id } });
    await tx.auditLog.create({ data: { actorId: principal.id, action: "content.deleted", entityType: "ContentItem", entityId: id, beforeData: current.data as Prisma.InputJsonValue, ...metadata } });
  });
  refresh(collection);
  redirect(`/admin/content/${collection.key}`);
}
