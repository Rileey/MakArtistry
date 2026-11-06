import { ChevronDown, ScrollText } from "lucide-react";
import { AdminPageHeader, EmptyState, ListFilters, adminPanelClass } from "@/components/admin/AdminUI";
import { formatAuditAction, formatDateTime } from "@/lib/admin/format";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";

function Snapshot({ label, data }: { label: string; data: unknown }) {
  return (
    <div>
      <h3 className="text-xs font-medium text-ink-soft">{label}</h3>
      <pre className="mt-1.5 overflow-auto whitespace-pre-wrap rounded-lg bg-canvas-soft p-3 text-xs leading-5">{data ? JSON.stringify(data, null, 2) : "None"}</pre>
    </div>
  );
}

export default async function AuditLogPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requirePermission("audit_log.view");
  const q = (await searchParams).q?.trim() ?? "";
  const logs = await prisma.auditLog.findMany({ where: q ? { OR: [{ action: { contains: q, mode: "insensitive" } }, { entityType: { contains: q, mode: "insensitive" } }, { entityId: { contains: q, mode: "insensitive" } }, { actor: { email: { contains: q, mode: "insensitive" } } }] } : undefined, orderBy: { createdAt: "desc" }, take: 100, include: { actor: { select: { name: true, email: true } } } });
  return (
    <div>
      <AdminPageHeader title="Audit log" description="A permanent record of administrative changes. Credentials are never logged." />
      <ListFilters basePath="/admin/audit-log" q={q} placeholder="Search actions, IDs or people" />
      <div className={`${adminPanelClass} divide-y divide-line`}>
        {logs.length ? logs.map((entry) => (
          <details key={entry.id} className="admin-disclosure">
            <summary className="flex items-center justify-between gap-4 px-5 py-3 transition-colors hover:bg-canvas-soft/60">
              <span className="min-w-0">
                <span className="block text-sm font-medium">{formatAuditAction(entry.action)}</span>
                <span className="block truncate text-[13px] text-ink-soft">{entry.actor?.name ?? entry.actor?.email ?? "System"} · {entry.entityType}</span>
              </span>
              <span className="flex shrink-0 items-center gap-3">
                <time className="hidden text-[13px] text-ink-soft sm:block">{formatDateTime(entry.createdAt)}</time>
                <ChevronDown className="admin-chevron size-4 text-ink-soft" aria-hidden="true" />
              </span>
            </summary>
            <div className="grid gap-4 px-5 pb-4 lg:grid-cols-2">
              <Snapshot label="Before" data={entry.beforeData} />
              <Snapshot label="After" data={entry.afterData} />
              {entry.entityId && <p className="break-all text-xs text-ink-muted lg:col-span-2">ID {entry.entityId}</p>}
            </div>
          </details>
        )) : <EmptyState icon={ScrollText} title="No entries match" />}
      </div>
    </div>
  );
}
