import Link from "next/link";
import { PencilRuler } from "lucide-react";
import { AdminPageHeader, DataTable, DataTableHead, EmptyState, ListFilters, StatusPill, UnreadDot, adminPanelClass, tableCellClass, tableRowClass, tableRowLinkClass } from "@/components/admin/AdminUI";
import { formatDateTime } from "@/lib/admin/format";
import { CUSTOM_ORDER_STATUSES } from "@/lib/admin/workflows";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";

export default async function CustomOrdersPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  await requirePermission("custom_orders.view");
  const query = await searchParams;
  const q = query.q?.trim() ?? "";
  const status = CUSTOM_ORDER_STATUSES.includes(query.status as (typeof CUSTOM_ORDER_STATUSES)[number]) ? query.status : undefined;
  const where = { ...(status ? { status } : {}), ...(q ? { OR: [{ requestNumber: { contains: q, mode: "insensitive" as const } }, { email: { contains: q, mode: "insensitive" as const } }, { firstName: { contains: q, mode: "insensitive" as const } }, { lastName: { contains: q, mode: "insensitive" as const } }] } : {}) };
  const requests = await prisma.customOrderRequest.findMany({ where, orderBy: { createdAt: "desc" }, take: 50, include: { assignedTo: { select: { name: true, email: true } } } });
  return (
    <div>
      <AdminPageHeader title="Custom orders" description="Quote requests from guests and customers." />
      <ListFilters basePath="/admin/custom-orders" q={q} placeholder="Search requests" status={status} statuses={CUSTOM_ORDER_STATUSES} />
      <div className={adminPanelClass}>
        {requests.length ? (
          <DataTable>
            <DataTableHead columns={[{ label: "Request" }, { label: "Customer", className: "hidden md:table-cell" }, { label: "Product", className: "hidden lg:table-cell" }, { label: "Status" }, { label: "Assigned to", className: "hidden xl:table-cell" }]} />
            <tbody>
              {requests.map((item) => (
                <tr key={item.id} className={tableRowClass}>
                  <td className={tableCellClass}>
                    <Link href={`/admin/custom-orders/${item.id}`} className={tableRowLinkClass}>{item.requestNumber}</Link>
                    {!item.isRead && <UnreadDot />}
                    <span className="block text-[13px] text-ink-soft">{formatDateTime(item.createdAt)}</span>
                  </td>
                  <td className={`${tableCellClass} hidden md:table-cell`}>{item.firstName} {item.lastName}<span className="block text-[13px] text-ink-soft">{item.email}</span></td>
                  <td className={`${tableCellClass} hidden lg:table-cell`}>{item.productType}<span className="block text-[13px] text-ink-soft">{item.quantityRange}</span></td>
                  <td className={tableCellClass}><StatusPill status={item.status} /></td>
                  <td className={`${tableCellClass} hidden text-ink-soft xl:table-cell`}>{item.assignedTo?.name ?? item.assignedTo?.email ?? "Unassigned"}</td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        ) : <EmptyState icon={PencilRuler} title="No requests match" description="Try a different status or search." />}
      </div>
    </div>
  );
}
