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
import type { AdminField, AdminRule } from "@/lib/product-options";
import { asDraft, productDraftSchema } from "@/lib/product-variant-schema";
import { compileDetails, compileOptions, optionPhotos, type ProductDraft, type VariantOption } from "@/lib/product-variants";
import { SHOP_ALL } from "@/lib/category-tabs";

const productSchema = z.object({
  id: z.string().cuid().optional().or(z.literal("")),
  newCategoryName: z.string().trim().max(120),
  newCategorySlug: z.string().trim().toLowerCase().max(160),
  newCategoryVariant: z.enum(["editorial", "commerce"]),
  isListed: z.boolean(),
  intent: z.enum(["draft", "publish", "archive"]),
});

/** Everything the product turns into once its variant cards are compiled. */
type CompiledProduct = {
  draft: ProductDraft;
  fields: AdminField[];
  pricingRules: AdminRule[];
  details: { label: string; value: string }[];
  shippingNote: string;
  seoTitle: string;
  seoDescription: string;
  relatedSlugs: string[];
  photos: string[];
  availableQuantity: number;
  basePriceKobo: number | null;
};

function compile(draft: ProductDraft, previous: Parameters<typeof compileOptions>[1]): CompiledProduct {
  const built = compileOptions(draft.options, previous);
  const { fields, pricingRules } = validateProductConfiguration(built.fields, built.pricingRules);
  const text = compileDetails(built.options);
  const price = draft.basePriceNaira.trim();
  if (!draft.quoteOnly && price === "") throw new FormError(`${draft.title} needs a base price, or tick "No fixed price".`);
  if (price !== "" && !/^\d{1,10}$/.test(price)) throw new FormError(`${draft.title} has an invalid base price.`);
  return {
    draft: { ...draft, options: built.options },
    fields,
    pricingRules,
    details: text.details,
    shippingNote: text.shippingNote,
    seoTitle: text.seoTitle,
    seoDescription: text.seoDescription,
    relatedSlugs: text.relatedSlugs,
    photos: optionPhotos(built.options),
    availableQuantity: Math.min(1_000_000, built.options.reduce((total, option) => total + option.quantity, 0)),
    basePriceKobo: draft.quoteOnly ? null : Number(price) * 100,
  };
}

export async function saveProduct(formData: FormData) {
  return formAction(() => writeSaveProduct(formData));
}

async function writeSaveProduct(formData: FormData) {
  const parsed = productSchema.parse({
    id: formData.get("id") ?? "",
    newCategoryName: formData.get("newCategoryName") ?? "",
    newCategorySlug: formData.get("newCategorySlug") ?? "",
    newCategoryVariant: formData.get("newCategoryVariant") ?? "editorial",
    isListed: formData.get("isListed") === "on",
    intent: formData.get("intent"),
  });
  const principal = await requirePermission(parsed.id ? "products.update" : "products.create");
  if (parsed.intent === "publish") await requirePermission("products.publish");
  if (parsed.intent === "archive") await requirePermission("products.archive");

  const draft = asDraft(productDraftSchema.parse(JSON.parse(z.string().parse(formData.get("productJson")))));
  if (draft.categoryId === "__new__") await requirePermission("categories.manage");

  // Advanced settings still edit the product's hand-written fields.
  const advancedFields = z.array(z.record(z.string(), z.unknown())).max(80).parse(JSON.parse(z.string().parse(formData.get("advancedFieldsJson")))) as unknown as AdminField[];
  const advancedRules = z.array(z.record(z.string(), z.unknown())).max(100).parse(JSON.parse(z.string().parse(formData.get("advancedRulesJson")))) as unknown as AdminRule[];

  const current = parsed.id
    ? await prisma.product.findUniqueOrThrow({ where: { id: parsed.id }, include: { images: true, tags: { select: { id: true } } } })
    : null;

  // The saved product is read for what to preserve; Advanced settings say what to carry forward.
  const main = compile(draft, {
    fields: (current?.fields ?? []) as unknown as AdminField[],
    rules: (current?.pricingRules ?? []) as unknown as AdminRule[],
    options: (current?.options ?? []) as unknown as VariantOption[],
    keep: { fields: advancedFields, rules: advancedRules },
  });

  // A slug belongs to one product across the whole shop. Older ProductVariant rows, if any are
  // left over, still sell under /shop, so their slugs are taken too.
  const [slugProducts, slugVariants] = await Promise.all([
    prisma.product.findMany({ where: { slug: draft.slug, ...(current ? { NOT: { id: current.id } } : {}) }, select: { slug: true } }),
    prisma.productVariant.findMany({ where: { slug: draft.slug }, select: { slug: true } }),
  ]);
  const taken = [...slugProducts, ...slugVariants].map(({ slug }) => slug);
  if (taken.length) throw new FormError(`Already in use by another product: ${[...new Set(taken)].join(", ")}.`);

  if (main.draft.subtitle.trim() === "") throw new FormError(`${main.draft.title} needs a subtitle.`);
  if (main.draft.description.trim().length < 10) throw new FormError(`${main.draft.title} needs a description of at least 10 characters.`);
  // One variant is the product as it is. More than one is a choice, so each needs a size to show.
  if (main.draft.options.length > 1 && main.draft.options.some(({ size }) => size.trim() === "")) throw new FormError(`Every variant in ${main.draft.title} needs a size, because there is more than one.`);
  const colours = main.fields.flatMap(({ options }) => options ?? []).filter(({ color }) => color !== undefined);
  if (colours.some(({ color }) => !/^#[0-9a-f]{6}$/i.test(color ?? ""))) throw new FormError(`Every colour in ${main.draft.title} needs a colour code like #A5668B.`);

  if (parsed.intent === "publish") {
    if (main.draft.options.every(({ images }) => images.length === 0)) throw new FormError(`${main.draft.title} needs at least one variant image before it can be published.`);
    if (main.draft.isAvailable && main.availableQuantity < 1) throw new FormError(`${main.draft.title} is available but has no quantity in stock.`);
  }

  // Variant photos are picked from the media library, so each one must still be there.
  const photos = [...new Set(main.photos)];
  const assets = photos.length ? await prisma.mediaAsset.findMany({ where: { secureUrl: { in: photos }, kind: "IMAGE" }, select: { id: true, secureUrl: true, altText: true } }) : [];
  if (assets.length !== photos.length) throw new FormError("One or more chosen photos are no longer in the media library. Choose them again.");
  const assetByUrl = new Map(assets.map((asset) => [asset.secureUrl, asset]));
  /** Every variant's photos in the order they were picked, first variant first, without repeats. */
  const gallery = [...new Set(main.draft.options.flatMap(({ images }) => images))].map((url) => assetByUrl.get(url)!).filter(Boolean);

  const tagIds = [...new Set(main.draft.tagIds)];
  const tags = await prisma.productTag.findMany({ where: { id: { in: tagIds }, OR: [{ status: "ACTIVE" }, { id: { in: current?.tags.map(({ id }) => id) ?? [] } }] }, select: { id: true, name: true } });
  if (tags.length !== tagIds.length) throw new FormError("Choose events and collections from the list.");

  if (current?.status === "PUBLISHED" && parsed.intent === "draft") await requirePermission("products.publish");
  if (current?.status === "PUBLISHED" && current.slug !== draft.slug) throw new FormError("Published product slugs cannot change until the product is unpublished.");

  const status: ProductStatus = parsed.intent === "archive" ? "ARCHIVED" : parsed.intent === "publish" ? "PUBLISHED" : "DRAFT";
  const metadata = await requestAuditMetadata();
  const json = (value: unknown) => value as Prisma.InputJsonValue;

  const product = await prisma.$transaction(async (tx) => {
    let categoryId = draft.categoryId;
    if (categoryId === "__new__") {
      const newCategory = z
        .object({ name: z.string().trim().min(2).max(120), slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), variant: z.enum(["editorial", "commerce"]) })
        .parse({ name: parsed.newCategoryName, slug: parsed.newCategorySlug || slugify(parsed.newCategoryName), variant: parsed.newCategoryVariant });
      const created = await tx.productCategory.create({ data: { name: newCategory.name, slug: newCategory.slug, variant: newCategory.variant, tabs: [SHOP_ALL], status: "ACTIVE", sortOrder: await tx.productCategory.count() } });
      categoryId = created.id;
      await tx.auditLog.create({ data: { actorId: principal.id, action: "category.created", entityType: "ProductCategory", entityId: created.id, afterData: { name: created.name, slug: created.slug, status: created.status }, ...metadata } });
    } else {
      const category = await tx.productCategory.findFirst({ where: { id: categoryId, OR: [{ status: "ACTIVE" }, { id: current?.categoryId }] }, select: { id: true } });
      if (!category) throw new FormError("Choose an active product category.");
    }
    const payload = {
      slug: main.draft.slug,
      title: main.draft.title,
      subtitle: main.draft.subtitle,
      description: main.draft.description,
      categoryId,
      basePriceKobo: main.basePriceKobo,
      quoteOnly: main.draft.quoteOnly,
      layout: main.draft.layout,
      badge: main.draft.badge || null,
      isAvailable: main.draft.isAvailable,
      availableQuantity: main.availableQuantity,
      isListed: parsed.isListed,
      shippingNote: main.shippingNote,
      seoTitle: main.seoTitle || null,
      seoDescription: main.seoDescription || null,
      options: json(main.draft.options),
      fields: json(main.fields),
      pricingRules: json(main.pricingRules),
      details: json(main.details),
      relatedSlugs: json(main.relatedSlugs),
      status,
      publishedAt: status === "PUBLISHED" ? (current?.publishedAt ?? new Date()) : null,
    };
    const mainTags = main.draft.tagIds.map((id) => ({ id }));
    const saved = current
      ? await tx.product.update({ where: { id: current.id }, data: { ...payload, tags: { set: mainTags } } })
      : await tx.product.create({ data: { ...payload, tags: { connect: mainTags }, sortOrder: await tx.product.count({ where: { categoryId } }) } });

    await tx.productImage.deleteMany({ where: { productId: saved.id } });
    if (gallery.length) await tx.productImage.createMany({ data: gallery.map((asset, index) => ({ productId: saved.id, mediaId: asset.id, altText: asset.altText || saved.title, sortOrder: index, isPrimary: index === 0 })) });

    await tx.auditLog.create({
      data: {
        actorId: principal.id,
        action: current ? `product.${status.toLowerCase()}` : "product.created",
        entityType: "Product",
        entityId: saved.id,
        beforeData: current ? { slug: current.slug, title: current.title, status: current.status, isAvailable: current.isAvailable, availableQuantity: current.availableQuantity } : undefined,
        afterData: { slug: saved.slug, title: saved.title, status: saved.status, isAvailable: saved.isAvailable, availableQuantity: saved.availableQuantity, tags: tags.map(({ name }) => name), variants: main.draft.options.length },
        ...metadata,
      },
    });
    return saved;
  });

  revalidatePath("/"); revalidatePath("/shop"); revalidatePath("/shop/category/[slug]", "page"); revalidatePath("/shop/events/[slug]", "page"); revalidatePath("/shop/collections/[slug]", "page");
  for (const slug of new Set([draft.slug, ...(current ? [current.slug] : [])])) revalidatePath(`/shop/${slug}`);
  revalidatePath("/admin/products"); revalidatePath("/admin/categories");
  redirect(`/admin/products/${product.id}`);
}

export async function deleteProduct(formData: FormData) {
  const principal = await requirePermission("products.delete");
  const id = z.string().cuid().parse(formData.get("id"));
  const product = await prisma.product.findUniqueOrThrow({ where: { id }, include: { variants: { select: { slug: true } } } });
  if (product.status !== "ARCHIVED") throw new FormError("Only archived products can be permanently deleted.");
  const slugs = [product.slug, ...product.variants.map((variant) => variant.slug)];
  const historicalItems = await prisma.orderItem.count({ where: { productSlug: { in: slugs } } });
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
