import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { formatStatus } from "@/lib/admin/format";

type HeaderLink = { href: string; label: string };

export const adminInputClass = "w-full rounded-lg border border-line-strong bg-white px-3 py-2 text-sm outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-ink-muted focus:border-mauve focus:ring-3 focus:ring-mauve/15 disabled:bg-canvas-soft disabled:text-ink-soft";
export const adminButtonClass = "inline-flex items-center justify-center gap-2 rounded-lg bg-mauve px-3.5 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-mauve-hover disabled:cursor-not-allowed disabled:opacity-50";
export const adminSecondaryButtonClass = "inline-flex items-center justify-center gap-2 rounded-lg border border-line-strong bg-white px-3.5 py-2 text-sm font-medium text-ink transition-colors duration-150 hover:bg-canvas-soft disabled:cursor-not-allowed disabled:opacity-50";
export const adminDangerButtonClass = "inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-sm font-medium text-red-700 transition-colors duration-150 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40";
export const adminDangerSolidButtonClass = "inline-flex items-center justify-center gap-2 rounded-lg bg-red-700 px-3.5 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-red-800";
export const adminLabelClass = "block text-[13px] font-medium text-ink";
export const adminHintClass = "mt-1 block text-xs font-normal text-ink-soft";
export const adminPanelClass = "rounded-xl border border-line bg-white";
export const adminPanelTitleClass = "text-[15px] font-semibold text-ink";
export const adminCheckRowClass = "flex items-start gap-3 rounded-lg border border-line p-3 text-sm transition-colors duration-150 hover:bg-canvas-soft has-checked:border-mauve/40 has-checked:bg-mauve-pale/20";

export function AdminPageHeader({
  title,
  description,
  back,
  action,
  secondaryAction,
  status,
}: {
  title: string;
  description?: string;
  back?: HeaderLink;
  action?: HeaderLink;
  secondaryAction?: HeaderLink;
  status?: string;
}) {
  return (
    <header className="mb-6">
      {back && (
        <Link href={back.href} className="press -ml-1 mb-2 inline-flex items-center gap-0.5 rounded px-1 text-[13px] text-ink-soft transition-colors hover:text-ink">
          <ChevronLeft className="size-4" aria-hidden="true" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-semibold leading-tight tracking-[-0.015em] sm:text-[28px]">{title}</h1>
            {status && <StatusPill status={status} />}
          </div>
          {description && <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-soft">{description}</p>}
        </div>
        {(action || secondaryAction) && (
          <div className="flex shrink-0 gap-2">
            {secondaryAction && <Link href={secondaryAction.href} className={`press ${adminSecondaryButtonClass}`}>{secondaryAction.label}</Link>}
            {action && <Link href={action.href} className={`press ${adminButtonClass}`}>{action.label}</Link>}
          </div>
        )}
      </div>
    </header>
  );
}

export function Panel({
  title,
  description,
  action,
  children,
  className = "",
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`${adminPanelClass} ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <div>
            {title && <h2 className={adminPanelTitleClass}>{title}</h2>}
            {description && <p className="mt-0.5 text-xs leading-5 text-ink-soft">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function StatGrid({ children }: { children: React.ReactNode }) {
  return <section className={`${adminPanelClass} grid grid-cols-2 divide-line max-sm:[&>*:nth-child(n+3)]:border-t max-sm:[&>*:nth-child(even)]:border-l sm:flex sm:divide-x`}>{children}</section>;
}

export function StatCard({ label, value, href }: { label: string; value: number; href?: string }) {
  const content = (
    <>
      <p className="text-[13px] leading-5 text-ink-soft">{label}</p>
      <p className="mt-1 font-display text-[28px] font-semibold leading-none tracking-[-0.015em] tabular-nums">{value}</p>
    </>
  );
  const className = "min-w-0 flex-1 border-line px-5 py-4 first:rounded-l-xl last:rounded-r-xl";
  return href ? <Link href={href} className={`press transition-colors hover:bg-canvas-soft/70 ${className}`}>{content}</Link> : <div className={className}>{content}</div>;
}

const STATUS_TONES: Record<string, string> = {
  success: "bg-emerald-50 text-emerald-800 before:bg-emerald-500",
  active: "bg-sky-50 text-sky-800 before:bg-sky-500",
  attention: "bg-amber-50 text-amber-900 before:bg-amber-500",
  danger: "bg-red-50 text-red-800 before:bg-red-500",
  neutral: "bg-stone-100 text-stone-700 before:bg-stone-400",
};

const STATUS_GROUPS: Record<string, keyof typeof STATUS_TONES> = {
  PUBLISHED: "success", COMPLETED: "success", ACTIVE: "success", RESOLVED: "success", APPROVED: "success",
  CONFIRMED: "active", PROCESSING: "active", READY: "active", SHIPPED: "active", REVIEWING: "active", QUOTED: "active", IN_PROGRESS: "active", SCHEDULED: "active",
  NEW: "attention", PENDING: "attention", DRAFT: "attention", INVITED: "attention",
  REJECTED: "danger", CANCELLED: "danger", DECLINED: "danger", SUSPENDED: "danger", SPAM: "danger",
};

export function StatusPill({ status }: { status: string }) {
  const tone = STATUS_TONES[STATUS_GROUPS[status] ?? "neutral"];
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium before:size-1.5 before:rounded-full ${tone}`}>{formatStatus(status)}</span>;
}

export function UnreadDot() {
  return <span className="ml-2 inline-block size-2 rounded-full bg-mauve align-middle" role="img" aria-label="Unread" title="Unread" />;
}

export function EmptyState({ icon: Icon, title, description }: { icon: LucideIcon; title: string; description?: string }) {
  return (
    <div className="px-6 py-14 text-center">
      <Icon className="mx-auto size-6 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
      <p className="mt-3 text-sm font-medium">{title}</p>
      {description && <p className="mx-auto mt-1 max-w-sm text-sm text-ink-soft">{description}</p>}
    </div>
  );
}

export function DataTable({ children }: { children: React.ReactNode }) {
  return <table className="w-full text-left text-sm">{children}</table>;
}

export function DataTableHead({ columns }: { columns: { label: string; className?: string }[] }) {
  return (
    <thead className="border-b border-line text-xs text-ink-soft">
      <tr>{columns.map(({ label, className = "" }) => <th key={label} scope="col" className={`px-4 py-2.5 font-medium sm:px-5 ${className}`}>{label}</th>)}</tr>
    </thead>
  );
}

export const tableRowClass = "relative border-b border-line transition-colors duration-100 last:border-0 hover:bg-canvas-soft/60";
export const tableCellClass = "px-4 py-3 align-middle sm:px-5";
// Stretches a row's primary link across the row, so the whole row is the click target.
export const tableRowLinkClass = "font-medium text-ink after:absolute after:inset-0 after:content-[''] hover:text-mauve-deep";

function filterHref(basePath: string, params: { q?: string; status?: string }) {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.status) search.set("status", params.status);
  const query = search.toString();
  return query ? `${basePath}?${query}` : basePath;
}

export function FilterTabs({ label, tabs }: { label: string; tabs: { href: string; label: string; current: boolean }[] }) {
  return (
    <nav aria-label={label} className="-mx-1 flex gap-0.5 overflow-x-auto px-1 pb-0.5">
      {tabs.map((tab) => (
        <Link key={tab.href} href={tab.href} aria-current={tab.current ? "page" : undefined} className={`press whitespace-nowrap rounded-md px-2.5 py-1 text-[13px] transition-colors ${tab.current ? "bg-charcoal font-medium text-white" : "text-ink-soft hover:bg-canvas-soft hover:text-ink"}`}>
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

export function ListFilters({
  basePath,
  q,
  placeholder,
  status,
  statuses,
}: {
  basePath: string;
  q: string;
  placeholder: string;
  status?: string;
  statuses?: readonly string[];
}) {
  return (
    <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
      {statuses && (
        <FilterTabs
          label="Filter by status"
          tabs={[undefined, ...statuses].map((value) => ({ href: filterHref(basePath, { q, status: value }), label: value ? formatStatus(value) : "All", current: value === status }))}
        />
      )}
      <form role="search" className="relative w-full xl:ml-auto xl:w-72">
        {status && <input type="hidden" name="status" value={status} />}
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
        <input name="q" type="search" defaultValue={q} placeholder={placeholder} aria-label={placeholder} className={`${adminInputClass} pl-9`} />
      </form>
    </div>
  );
}

export function Pagination({ page, pageSize, total, shown, hrefFor }: { page: number; pageSize: number; total: number; shown: number; hrefFor: (page: number) => string }) {
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const hasNext = page * pageSize < total;
  const linkClass = "press inline-flex size-8 items-center justify-center rounded-lg border border-line-strong bg-white text-ink transition-colors hover:bg-canvas-soft";
  const disabledClass = "inline-flex size-8 items-center justify-center rounded-lg border border-line text-ink-muted";
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-[13px] text-ink-soft">
      <p className="tabular-nums">{first}–{first + Math.max(shown - 1, 0)} of {total}</p>
      <div className="flex gap-1.5">
        {page > 1 ? <Link href={hrefFor(page - 1)} aria-label="Previous page" className={linkClass}><ChevronLeft className="size-4" aria-hidden="true" /></Link> : <span className={disabledClass} aria-hidden="true"><ChevronLeft className="size-4" /></span>}
        {hasNext ? <Link href={hrefFor(page + 1)} aria-label="Next page" className={linkClass}><ChevronRight className="size-4" aria-hidden="true" /></Link> : <span className={disabledClass} aria-hidden="true"><ChevronRight className="size-4" /></span>}
      </div>
    </nav>
  );
}

// Floats over a long form so its actions stay in reach while scrolling.
export function FormActionBar({ children }: { children: React.ReactNode }) {
  return <div className="admin-glass sticky bottom-3 z-20 flex flex-wrap items-center gap-2 rounded-xl border border-line/80 px-3 py-2.5 shadow-lg shadow-black/5">{children}</div>;
}

export function DefinitionList({ rows }: { rows: { label: string; value: React.ReactNode }[] }) {
  return (
    <dl className="space-y-2.5 text-sm">
      {rows.map(({ label, value }) => (
        <div key={label} className="flex items-baseline justify-between gap-4">
          <dt className="shrink-0 text-ink-soft">{label}</dt>
          <dd className="min-w-0 break-words text-right">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
