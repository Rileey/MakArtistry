import Link from "next/link";
import { ScrollText, ShoppingBag } from "lucide-react";
import { AdminPageHeader, EmptyState, Panel, StatCard, StatGrid, StatusPill, UnreadDot, tableRowClass, tableRowLinkClass } from "@/components/admin/AdminUI";
import { formatAuditAction, formatDate, formatDateTime, formatNaira } from "@/lib/admin/format";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";

const viewLinkClass = "press text-[13px] text-mauve-deep hover:underline underline-offset-2";

export default async function AdminDashboard() {
  const principal = await requirePermission("dashboard.view");
  const canOrders = principal.permissions.includes("orders.view");
  const canCustom = principal.permissions.includes("custom_orders.view");
  const canBlog = principal.permissions.includes("blog.view");
  const canProducts = principal.permissions.includes("products.view");
  const canAudit = principal.permissions.includes("audit_log.view");
  const canReviews = principal.permissions.includes("products.update");

  const [orderCount, customCount, draftPosts, draftProducts, pendingReviews, recentOrders, recentActivity] = await Promise.all([
    canOrders ? prisma.order.count({ where: { status: { in: ["PENDING", "CONFIRMED", "PROCESSING"] } } }) : 0,
    canCustom ? prisma.customOrderRequest.count({ where: { status: { in: ["NEW", "REVIEWING", "QUOTED"] } } }) : 0,
    canBlog ? prisma.blogPost.count({ where: { status: { in: ["DRAFT", "SCHEDULED"] } } }) : 0,
    canProducts ? prisma.product.count({ where: { status: "DRAFT" } }) : 0,
    canReviews ? prisma.productReview.count({ where: { status: "PENDING" } }) : 0,
    canOrders ? prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 6, select: { id: true, orderNumber: true, firstName: true, lastName: true, status: true, total: true, isRead: true, createdAt: true } }) : [],
    canAudit ? prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 6, include: { actor: { select: { name: true, email: true } } } }) : [],
  ]);

  return (
    <div>
      <AdminPageHeader title="Dashboard" description="Work that needs attention across the store and studio." />
      <StatGrid>
        {canOrders && <StatCard label="Open orders" value={orderCount} href="/admin/orders" />}
        {canCustom && <StatCard label="Custom requests" value={customCount} href="/admin/custom-orders" />}
        {canBlog && <StatCard label="Unpublished posts" value={draftPosts} href="/admin/blog" />}
        {canProducts && <StatCard label="Draft products" value={draftProducts} href="/admin/products" />}
        {canReviews && <StatCard label="Reviews to approve" value={pendingReviews} href="/admin/reviews?status=PENDING" />}
      </StatGrid>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.45fr_1fr]">
        {canOrders && (
          <section className="rounded-xl border border-line bg-white">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <h2 className="text-[15px] font-semibold">Recent orders</h2>
              <Link href="/admin/orders" className={viewLinkClass}>View all</Link>
            </div>
            {recentOrders.length ? (
              <ul>
                {recentOrders.map((order) => (
                  <li key={order.id} className={`${tableRowClass} flex items-center justify-between gap-4 px-5 py-3 text-sm`}>
                    <div className="min-w-0">
                      <Link href={`/admin/orders/${order.id}`} className={tableRowLinkClass}>{order.orderNumber}</Link>
                      {!order.isRead && <UnreadDot />}
                      <p className="truncate text-[13px] text-ink-soft">{order.firstName} {order.lastName} · {formatDate(order.createdAt)}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-4">
                      <span className="hidden sm:inline"><StatusPill status={order.status} /></span>
                      <span className="w-20 text-right font-medium tabular-nums">{formatNaira(order.total)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : <EmptyState icon={ShoppingBag} title="No orders yet" description="New shop orders show up here as soon as they are placed." />}
          </section>
        )}
        {canAudit && (
          <Panel title="Recent activity" action={<Link href="/admin/audit-log" className={viewLinkClass}>View log</Link>}>
            {recentActivity.length ? (
              <ol className="space-y-3.5">
                {recentActivity.map((entry) => (
                  <li key={entry.id} className="text-sm">
                    <p className="font-medium">{formatAuditAction(entry.action)}</p>
                    <p className="text-[13px] text-ink-soft">{entry.actor?.name ?? entry.actor?.email ?? "System"} · {formatDateTime(entry.createdAt)}</p>
                  </li>
                ))}
              </ol>
            ) : <EmptyState icon={ScrollText} title="No changes yet" />}
          </Panel>
        )}
      </div>
    </div>
  );
}
