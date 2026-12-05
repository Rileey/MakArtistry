import { notFound } from "next/navigation";
import { loadPickerMedia } from "@/lib/admin/picker-media";
import { AdminPageHeader, Panel, adminDangerButtonClass, adminPanelClass } from "@/components/admin/AdminUI";
import { ConfirmButton } from "@/components/admin/AdminFormControls";
import { ProductForm } from "@/components/admin/ProductForm";
import { hasPermission, requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { deleteProduct, saveProduct } from "../actions";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const principal = await requirePermission("products.view");
  const productId = (await params).id;
  const [product, tags, categories, media] = await Promise.all([
    prisma.product.findUnique({
      where: { id: productId },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        tags: { select: { id: true } },
      },
    }),
    prisma.productTag.findMany({ where: { OR: [{ status: "ACTIVE" }, { products: { some: { id: productId } } }, { variants: { some: { productId } } }] }, orderBy: [{ kind: "asc" }, { sortOrder: "asc" }], select: { id: true, name: true, kind: true, status: true } }),
    prisma.productCategory.findMany({ where: { OR: [{ status: "ACTIVE" }, { products: { some: { id: productId } } }] }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    loadPickerMedia(),
  ]);
  if (!product) notFound();

  return (
    <div>
      <AdminPageHeader
        title={product.title}
        description={`/${product.slug}`}
        status={product.status}
        back={{ href: "/admin/products", label: "Products" }}
        secondaryAction={{ href: `/admin/products/${product.id}/preview`, label: "Preview" }}
      />
      {hasPermission(principal, "products.update") ? (
        <ProductForm
          action={saveProduct}
          categories={categories}
          tags={tags}
          media={media}
          product={{ ...product, options: product.options, fields: product.fields, pricingRules: product.pricingRules, details: product.details, relatedSlugs: product.relatedSlugs }}
          canPublish={hasPermission(principal, "products.publish")}
          canArchive={hasPermission(principal, "products.archive")}
          canManageCategories={hasPermission(principal, "categories.manage")}
        />
      ) : (
        <p className={`${adminPanelClass} p-6 text-sm text-ink-soft`}>You have read-only product access.</p>
      )}
      {hasPermission(principal, "products.delete") && product.status === "ARCHIVED" && (
        <Panel title="Delete product" className="mt-6">
          <form action={deleteProduct} className="flex flex-wrap items-center justify-between gap-3">
            <input type="hidden" name="id" value={product.id} />
            <p className="text-sm text-ink-soft">This cannot be undone. Products in order history cannot be deleted.</p>
            <ConfirmButton confirmTitle={`Delete ${product.title}?`} confirmText="This permanently removes the product and all of its variants from your catalogue. You can’t undo this." className={adminDangerButtonClass}>
              Delete permanently
            </ConfirmButton>
          </form>
        </Panel>
      )}
    </div>
  );
}
