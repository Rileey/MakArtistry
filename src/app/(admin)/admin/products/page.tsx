import { ArrowDown, ArrowUp, Package } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { AdminPageHeader, DataTable, DataTableHead, EmptyState, StatusPill, adminPanelClass, tableCellClass, tableRowClass, tableRowLinkClass } from "@/components/admin/AdminUI";
import { formatKobo } from "@/lib/admin/format";
import { UNTRACKED_STOCK } from "@/lib/inventory";
import { hasPermission, requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { moveProduct } from "./actions";

const moveButtonClass = "flex size-7 items-center justify-center rounded-md text-ink-soft transition-colors hover:bg-canvas-soft hover:text-ink";

export default async function ProductsPage() {
  const principal = await requirePermission("products.view");
  const products = await prisma.product.findMany({ orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }], include: { category: true, images: { orderBy: { sortOrder: "asc" }, take: 1, include: { media: true } } } });
  const canReorder = hasPermission(principal, "products.update");
  return (
    <div>
      <AdminPageHeader title="Products" description="Everything in the storefront catalogue." action={hasPermission(principal, "products.create") ? { href: "/admin/products/new", label: "New product" } : undefined} />
      <div className={adminPanelClass}>
        {products.length ? (
          <DataTable>
            <DataTableHead columns={[{ label: "Product" }, { label: "Category", className: "hidden lg:table-cell" }, { label: "Price", className: "hidden sm:table-cell" }, { label: "Stock", className: "hidden md:table-cell" }, { label: "Status" }, ...(canReorder ? [{ label: "Order", className: "hidden sm:table-cell w-20" }] : [])]} />
            <tbody>
              {products.map((product) => {
                const inStock = product.isAvailable && product.availableQuantity > 0;
                const cover = product.images[0]?.media;
                return (
                  <tr key={product.id} className={tableRowClass}>
                    <td className={tableCellClass}>
                      <div className="flex items-center gap-3">
                        <div className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-canvas-soft">
                          {cover && <Image src={cover.secureUrl} alt="" fill sizes="40px" className="object-cover" />}
                        </div>
                        <div className="min-w-0">
                          <Link href={`/admin/products/${product.id}`} className={`block ${tableRowLinkClass}`}>{product.title}</Link>
                          <span className="hidden text-[13px] text-ink-soft sm:block">/{product.slug}{product.isListed ? "" : " · Not in shop listing"}</span>
                        </div>
                      </div>
                    </td>
                    <td className={`${tableCellClass} hidden text-ink-soft lg:table-cell`}>{product.category.name}</td>
                    <td className={`${tableCellClass} hidden tabular-nums sm:table-cell`}>{product.quoteOnly || product.basePriceKobo == null ? <span className="text-ink-soft">Quote only</span> : formatKobo(product.basePriceKobo)}</td>
                    <td className={`${tableCellClass} hidden tabular-nums md:table-cell`}>{product.availableQuantity >= UNTRACKED_STOCK ? <span className="text-ink-soft">Not tracked</span> : inStock ? product.availableQuantity : <span className="text-red-700">Out of stock</span>}</td>
                    <td className={tableCellClass}><StatusPill status={product.status} /></td>
                    {canReorder && (
                      <td className={`${tableCellClass} hidden sm:table-cell`}>
                        <div className="relative z-10 flex">
                          <form action={moveProduct}><input type="hidden" name="id" value={product.id} /><button name="direction" value="up" aria-label={`Move ${product.title} up`} className={moveButtonClass}><ArrowUp className="size-4" aria-hidden="true" /></button></form>
                          <form action={moveProduct}><input type="hidden" name="id" value={product.id} /><button name="direction" value="down" aria-label={`Move ${product.title} down`} className={moveButtonClass}><ArrowDown className="size-4" aria-hidden="true" /></button></form>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </DataTable>
        ) : <EmptyState icon={Package} title="No products yet" description="Create one, or run the legacy import." />}
      </div>
    </div>
  );
}
