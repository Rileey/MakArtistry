"use server";

import { formAction } from "@/lib/admin/form-action";
import { FormError } from "@/lib/form-error";
import { ProductStatus, type Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requestAuditMetadata } from "@/lib/audit";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/slug";
import { validateProductConfiguration } from "@/lib/product-schema";
import { COLOUR_ID } from "@/lib/product-options";

const productSchema = z.object({
  id: z.string().cuid().optional().or(z.literal("")),
  title: z.string().trim().min(2).max(160),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(160),
  subtitle: z.string().trim().min(1).max(200),
  description: z.string().trim().min(10).max(10000),
  categoryId: z.union([z.string().cuid(), z.literal("__new__")]),
  newCategoryName: z.string().trim().max(120),
  newCategorySlug: z.string().trim().toLowerCase().max(160),
  newCategoryVariant: z.enum(["editorial", "commerce"]),
  basePriceNaira: z.coerce.number().int().min(0).optional().or(z.literal("")),
  quoteOnly: z.boolean(),
  layout: z.enum(["simple", "options-panel", "wizard", "illustration"]),
  badge: z.enum(["custom"]).optional().or(z.literal("")),
  availability: z.enum(["AVAILABLE", "UNAVAILABLE"]),
  availableQuantity: z.coerce.number().int().min(0).max(1_000_000),
  isListed: z.boolean(),
  shippingNote: z.string().trim().min(2).max(2000),
  seoTitle: z.string().trim().max(160),
  seoDescription: z.string().trim().max(320),
  relatedSlugs: z.string().max(3000),
  intent: z.enum(["draft", "publish", "archive"]),
});

export async function saveProduct(formData: FormData) {
  return formAction(() => writeSaveProduct(formData));
}

async function writeSaveProduct(formData: FormData) {
  const parsed = productSchema.parse({ id: formData.get("id") ?? "", title: formData.get("title"), slug: formData.get("slug"), subtitle: formData.get("subtitle"), description: formData.get("description"), categoryId: formData.get("categoryId"), newCategoryName: formData.get("newCategoryName") ?? "", newCategorySlug: formData.get("newCategorySlug") ?? "", newCategoryVariant: formData.get("newCategoryVariant") ?? "editorial", basePriceNaira: formData.get("basePriceNaira") || "", quoteOnly: formData.get("quoteOnly") === "on", layout: formData.get("layout"), badge: formData.get("badge") ?? "", availability: formData.get("availability"), availableQuantity: formData.get("availableQuantity"), isListed: formData.get("isListed") === "on", shippingNote: formData.get("shippingNote"), seoTitle: formData.get("seoTitle") ?? "", seoDescription: formData.get("seoDescription") ?? "", relatedSlugs: formData.get("relatedSlugs") ?? "", intent: formData.get("intent") });
  const principal = await requirePermission(parsed.id ? "products.update" : "products.create");
  if (parsed.intent === "publish") await requirePermission("products.publish");
  if (parsed.intent === "archive") await requirePermission("products.archive");
  if (parsed.categoryId === "__new__") await requirePermission("categories.manage");
  const rawFields = JSON.parse(z.string().parse(formData.get("fieldsJson")));
  const rawRules = JSON.parse(z.string().parse(formData.get("pricingRulesJson")));
  const { fields, pricingRules } = validateProductConfiguration(rawFields, rawRules);
  const rawDetails = JSON.parse(z.string().parse(formData.get("detailsJson")));
  const details = z.array(z.object({ label: z.string().trim().max(100), value: z.string().trim().max(500) })).max(30).parse(rawDetails).filter(({ value }) => value.length > 0);
  if (details.some(({ label }) => !label)) throw new FormError("Every description detail with a value needs a name.");
  const imageIds = [...new Set(formData.getAll("imageIds").map(String))];
  const tagIds = [...new Set(formData.getAll("tagIds").map(String))].slice(0, 50);
  if (parsed.intent === "publish" && imageIds.length === 0) throw new FormError("A published product needs at least one image.");
  if (!parsed.quoteOnly && parsed.basePriceNaira === "") throw new FormError("A purchasable product needs a base price.");
  if (parsed.intent === "publish" && parsed.availability === "AVAILABLE" && parsed.availableQuantity < 1) throw new FormError("An available published product needs an available quantity of at least 1.");
  const sizeField = fields.find(({ id }) => id === "size");
  if (sizeField && (!sizeField.options || sizeField.options.length === 0)) throw new FormError("Add at least one available size or remove the size selector.");
  // Colour photos are picked from the media library, so each one must still be there.
  const colourOptions = fields.find(({ id }) => id === COLOUR_ID)?.options ?? [];
  if (colourOptions.some(({ color }) => !/^#[0-9a-f]{6}$/i.test(color ?? ""))) throw new FormError("Every colour needs a colour code like #A5668B.");
  const colourPhotos = [...new Set(colourOptions.flatMap(({ gallery }) => gallery ?? []))];
  if (colourPhotos.length && new Set((await prisma.mediaAsset.findMany({ where: { secureUrl: { in: colourPhotos }, kind: "IMAGE" }, select: { secureUrl: true } })).map(({ secureUrl }) => secureUrl)).size !== colourPhotos.length) throw new FormError("One or more colour photos are no longer in the media library. Choose them again.");
  const relatedSlugs = parsed.relatedSlugs.split(",").map((slug) => slug.trim()).filter(Boolean);
  const media = await prisma.mediaAsset.findMany({ where: { id: { in: imageIds }, kind: "IMAGE" }, select: { id: true, altText: true } });
  if (media.length !== imageIds.length) throw new FormError("One or more selected product images are invalid.");
  const current = parsed.id ? await prisma.product.findUniqueOrThrow({ where: { id: parsed.id }, include: { images: true, tags: { select: { id: true } } } }) : null;
  // A product can keep an archived tag it already has, but cannot take on a new archived one.
  const tags = await prisma.productTag.findMany({ where: { id: { in: tagIds }, OR: [{ status: "ACTIVE" }, { id: { in: current?.tags.map(({ id }) => id) ?? [] } }] }, select: { id: true, name: true } });
  if (tags.length !== tagIds.length) throw new FormError("Choose events and collections from the list.");
  if (current?.status === "PUBLISHED" && parsed.intent === "draft") await requirePermission("products.publish");
  if (current?.status === "PUBLISHED" && current.slug !== parsed.slug) throw new FormError("Published product slugs cannot change until the product is unpublished.");
  const status: ProductStatus = parsed.intent === "archive" ? "ARCHIVED" : parsed.intent === "publish" ? "PUBLISHED" : "DRAFT";
  const metadata = await requestAuditMetadata();
  const product = await prisma.$transaction(async (tx) => {
    let categoryId = parsed.categoryId;
    if (categoryId === "__new__") {
      const generatedSlug = (parsed.newCategorySlug || slugify(parsed.newCategoryName));
      const newCategory = z.object({ name: z.string().trim().min(2).max(120), slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), variant: z.enum(["editorial", "commerce"]) }).parse({ name: parsed.newCategoryName, slug: generatedSlug, variant: parsed.newCategoryVariant });
      const created = await tx.productCategory.create({ data: { name: newCategory.name, slug: newCategory.slug, variant: newCategory.variant, tabs: ["All"], status: "ACTIVE", sortOrder: await tx.productCategory.count() } });
      categoryId = created.id;
      await tx.auditLog.create({ data: { actorId: principal.id, action: "category.created", entityType: "ProductCategory", entityId: created.id, afterData: { name: created.name, slug: created.slug, status: created.status }, ...metadata } });
    } else {
      const category = await tx.productCategory.findFirst({ where: { id: categoryId, OR: [{ status: "ACTIVE" }, { id: current?.categoryId }] }, select: { id: true } });
      if (!category) throw new FormError("Choose an active product category.");
    }
    const payload = { slug: parsed.slug, title: parsed.title, subtitle: parsed.subtitle, description: parsed.description, categoryId, basePriceKobo: parsed.quoteOnly ? null : Number(parsed.basePriceNaira) * 100, quoteOnly: parsed.quoteOnly, layout: parsed.layout, badge: parsed.badge || null, isAvailable: parsed.availability === "AVAILABLE", availableQuantity: parsed.availableQuantity, isListed: parsed.isListed, shippingNote: parsed.shippingNote, seoTitle: parsed.seoTitle || null, seoDescription: parsed.seoDescription || null, fields: fields as unknown as Prisma.InputJsonValue, pricingRules: pricingRules as unknown as Prisma.InputJsonValue, details: details as Prisma.InputJsonValue, relatedSlugs: relatedSlugs as Prisma.InputJsonValue, status, publishedAt: status === "PUBLISHED" ? (current?.publishedAt ?? new Date()) : null };
    const tagLinks = tags.map(({ id }) => ({ id }));
    const saved = current ? await tx.product.update({ where: { id: current.id }, data: { ...payload, tags: { set: tagLinks } } }) : await tx.product.create({ data: { ...payload, tags: { connect: tagLinks }, sortOrder: await tx.product.count({ where: { categoryId } }) } });
    await tx.productImage.deleteMany({ where: { productId: saved.id } });
    if (imageIds.length) await tx.productImage.createMany({ data: imageIds.map((mediaId, index) => ({ productId: saved.id, mediaId, altText: media.find(({ id }) => id === mediaId)?.altText ?? saved.title, sortOrder: index, isPrimary: index === 0 })) });
    await tx.auditLog.create({ data: { actorId: principal.id, action: current ? `product.${status.toLowerCase()}` : "product.created", entityType: "Product", entityId: saved.id, beforeData: current ? { slug: current.slug, title: current.title, status: current.status, isAvailable: current.isAvailable, availableQuantity: current.availableQuantity } : undefined, afterData: { slug: saved.slug, title: saved.title, status: saved.status, isAvailable: saved.isAvailable, availableQuantity: saved.availableQuantity, tags: tags.map(({ name }) => name) }, ...metadata } });
    return saved;
  });
  revalidatePath("/"); revalidatePath("/shop"); revalidatePath("/shop/category/[slug]", "page"); revalidatePath("/shop/events/[slug]", "page"); revalidatePath("/shop/collections/[slug]", "page"); revalidatePath(`/shop/${product.slug}`); revalidatePath("/admin/products"); revalidatePath("/admin/categories");
  redirect(`/admin/products/${product.id}`);
}

export async function deleteProduct(formData: FormData) {
  const principal = await requirePermission("products.delete");
  const id = z.string().cuid().parse(formData.get("id"));
  const product = await prisma.product.findUniqueOrThrow({ where: { id } });
  if (product.status !== "ARCHIVED") throw new FormError("Only archived products can be permanently deleted.");
  const historicalItems = await prisma.orderItem.count({ where: { productSlug: product.slug } });
  if (historicalItems > 0) throw new FormError("This product has order history and must remain archived.");
  const metadata = await requestAuditMetadata();
  await prisma.$transaction(async (tx) => { await tx.product.delete({ where: { id } }); await tx.auditLog.create({ data: { actorId: principal.id, action: "product.deleted", entityType: "Product", entityId: id, beforeData: { slug: product.slug, title: product.title, status: product.status }, ...metadata } }); });
  revalidatePath("/admin/products"); revalidatePath("/shop"); revalidatePath("/shop/category/[slug]", "page"); revalidatePath("/shop/events/[slug]", "page"); revalidatePath("/shop/collections/[slug]", "page");
  redirect("/admin/products");
}

export async function moveProduct(formData: FormData) {
  const principal = await requirePermission("products.update");
  const parsed = z.object({ id: z.string().cuid(), direction: z.enum(["up", "down"]) }).parse({ id: formData.get("id"), direction: formData.get("direction") });
  const current = await prisma.product.findUniqueOrThrow({ where: { id: parsed.id } });
  const neighbor = await prisma.product.findFirst({ where: { categoryId: current.categoryId, sortOrder: parsed.direction === "up" ? { lt: current.sortOrder } : { gt: current.sortOrder } }, orderBy: { sortOrder: parsed.direction === "up" ? "desc" : "asc" } });
  if (!neighbor) return;
  const metadata = await requestAuditMetadata();
  await prisma.$transaction(async (tx) => { await tx.product.update({ where: { id: current.id }, data: { sortOrder: neighbor.sortOrder } }); await tx.product.update({ where: { id: neighbor.id }, data: { sortOrder: current.sortOrder } }); await tx.auditLog.create({ data: { actorId: principal.id, action: "product.reordered", entityType: "Product", entityId: current.id, afterData: { direction: parsed.direction }, ...metadata } }); });
  revalidatePath("/admin/products"); revalidatePath("/shop"); revalidatePath("/shop/category/[slug]", "page"); revalidatePath("/shop/events/[slug]", "page"); revalidatePath("/shop/collections/[slug]", "page");
}
