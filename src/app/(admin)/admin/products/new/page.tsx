import { redirect } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminUI";
import { ProductForm } from "@/components/admin/ProductForm";
import { requirePermission } from "@/lib/auth/dal";
import { products as hardcodedProducts } from "@/lib/data/products";
import { prisma } from "@/lib/db";
import { saveProduct } from "../actions";

export default async function NewProductPage({
  searchParams,
}: {
  searchParams: Promise<{ source?: string }>;
}) {
  const principal = await requirePermission("products.create");
  const sourceSlug = (await searchParams).source;
  const source = sourceSlug
    ? hardcodedProducts.find((product) => product.slug === sourceSlug)
    : undefined;

  const [tags, categories, media, existing] = await Promise.all([
    prisma.productTag.findMany({ where: { status: "ACTIVE" }, orderBy: [{ kind: "asc" }, { sortOrder: "asc" }], select: { id: true, name: true, kind: true, status: true } }),
    prisma.productCategory.findMany({
      where: { status: "ACTIVE" },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, slug: true },
    }),
    prisma.mediaAsset.findMany({
      where: { kind: "IMAGE", folder: "makartistry/products" },
      orderBy: { createdAt: "desc" },
      select: { id: true, altText: true, secureUrl: true },
    }),
    sourceSlug
      ? prisma.product.findUnique({ where: { slug: sourceSlug }, select: { id: true } })
      : null,
  ]);

  if (existing) redirect(`/admin/products/${existing.id}`);

  const sourceDraft = source
    ? {
        id: "",
        slug: source.slug,
        title: source.title,
        subtitle: source.subtitle,
        description: source.description,
        basePriceKobo: source.price == null ? null : Math.round(source.price * 100),
        quoteOnly: source.price == null,
        layout: source.layout,
        badge: source.badge === "custom" ? "custom" : null,
        isAvailable: false,
        availableQuantity: 0,
        shippingNote: source.shippingNote,
        seoTitle: null,
        seoDescription: null,
        categoryId:
          categories.find((category) => category.slug === source.categorySlug)?.id ??
          categories[0]?.id ??
          "",
        status: "DRAFT",
        fields: source.fields.map((field) => ({
          ...field,
          options: field.options?.map((option) => ({
            ...option,
            priceDelta:
              option.priceDelta == null ? undefined : Math.round(option.priceDelta * 100),
          })),
        })),
        pricingRules: source.pricingRules.map((rule) => ({
          ...rule,
          amount: Math.round(rule.amount * 100),
        })),
        details: source.details,
        relatedSlugs: source.related,
        images: [],
      }
    : undefined;

  return (
    <div>
      <AdminPageHeader
        back={{ href: "/admin/products", label: "Products" }}
        title={source ? `Edit ${source.title}` : "New product"}
        description={
          source
            ? "This verified hardcoded product has been copied into a new database draft. Select its uploaded gallery images, review inventory, then save or publish it. The current shop item remains live until you publish this draft."
            : "Save as a draft until its content, gallery, configuration, inventory, and server price have been checked."
        }
      />
      <ProductForm
        action={saveProduct}
        categories={categories}
        tags={tags}
        media={media}
        product={sourceDraft}
        canPublish={principal.permissions.includes("products.publish")}
        canArchive={false}
        canManageCategories={principal.permissions.includes("categories.manage")}
      />
    </div>
  );
}
