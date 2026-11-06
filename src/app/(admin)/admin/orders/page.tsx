import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { AdminPageHeader, DataTable, DataTableHead, EmptyState, ListFilters, Pagination, StatusPill, UnreadDot, adminPanelClass, tableCellClass, tableRowClass, tableRowLinkClass } from "@/components/admin/AdminUI";
import { formatDateTime, formatNaira } from "@/lib/admin/format";
import { ORDER_STATUSES } from "@/lib/admin/workflows";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";

const PAGE_SIZE = 25;

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  await requirePermission("orders.view");
  const query = await searchParams;
  const q = query.q?.trim() ?? "";
  const status = ORDER_STATUSES.includes(query.status as (typeof ORDER_STATUSES)[number]) ? query.status : undefined;
  const page = Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1);
  const where = { ...(status ? { status } : {}), ...(q ? { OR: [{ orderNumber: { contains: q, mode: "insensitive" as const } }, { email: { contains: q, mode: "insensitive" as const } }, { firstName: { contains: q, mode: "insensitive" as const } }, { lastName: { contains: q, mode: "insensitive" as const } }] } : {}) };
  const [orders, total] = await Promise.all([
    prisma.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, select: { id: true, orderNumber: true, firstName: true, lastName: true, email: true, status: true, total: true, isRead: true, createdAt: true } }),
    prisma.order.count({ where }),
  ]);
  const pageHref = (target: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    params.set("page", String(target));
    return `/admin/orders?${params}`;
  };
  return (
    <div>
      <AdminPageHeader title="Orders" description="Shop orders appear here as soon as they are placed." />
      <ListFilters basePath="/admin/orders" q={q} placeholder="Search orders" status={status} statuses={ORDER_STATUSES} />
      <div className={adminPanelClass}>
        {orders.length ? (
          <>
            <DataTable>
              <DataTableHead columns={[{ label: "Order" }, { label: "Customer", className: "hidden md:table-cell" }, { label: "Status" }, { label: "Received", className: "hidden lg:table-cell" }, { label: "Total", className: "text-right" }]} />
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id} className={tableRowClass}>
                    <td className={tableCellClass}>
                      <Link href={`/admin/orders/${order.id}`} className={tableRowLinkClass}>{order.orderNumber}</Link>
                      {!order.isRead && <UnreadDot />}
                      <span className="block text-[13px] text-ink-soft md:hidden">{order.firstName} {order.lastName}</span>
                    </td>
                    <td className={`${tableCellClass} hidden md:table-cell`}>{order.firstName} {order.lastName}<span className="block text-[13px] text-ink-soft">{order.email}</span></td>
                    <td className={tableCellClass}><StatusPill status={order.status} /></td>
                    <td className={`${tableCellClass} hidden whitespace-nowrap text-ink-soft lg:table-cell`}>{formatDateTime(order.createdAt)}</td>
                    <td className={`${tableCellClass} text-right font-medium tabular-nums`}>{formatNaira(order.total)}</td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <Pagination page={page} pageSize={PAGE_SIZE} total={total} shown={orders.length} hrefFor={pageHref} />
          </>
        ) : <EmptyState icon={ShoppingBag} title="No orders match" description="Try a different status or search." />}
      </div>
    </div>
  );
}
