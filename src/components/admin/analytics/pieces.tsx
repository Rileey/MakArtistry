import { ArrowDown, ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

// The pieces the analytics page is built from. Everything here is magnitude on a single brand hue:
// longer means more, darker means further along. No chart uses a second colour to mean a second
// thing, so nothing depends on telling two hues apart.

const compact = (value: number) =>
  value >= 10_000 ? `${(value / 1000).toFixed(value >= 100_000 ? 0 : 1)}K` : value.toLocaleString("en-GB");

export const asPercent = (share: number) => `${(share * 100).toFixed(share >= 0.1 || share === 0 ? 0 : 1)}%`;

/** The share a figure moved against the same length of time before it. */
function change(value: number, before: number) {
  if (before === 0) return value === 0 ? 0 : null;
  return (value - before) / before;
}

/**
 * One figure with how it moved. `hero` is the number the page leads with; there is exactly one.
 * `invert` is for figures where down is the good direction.
 */
export function TrendStat({
  label,
  value,
  before,
  format = compact,
  hero = false,
  note,
}: {
  label: string;
  value: number;
  before: number;
  format?: (value: number) => string;
  hero?: boolean;
  note?: string;
}) {
  const moved = change(value, before);
  const Icon = moved === null || moved === 0 ? Minus : moved > 0 ? ArrowUpRight : ArrowDownRight;
  const tone = moved === null || moved === 0 ? "text-ink-muted" : moved > 0 ? "text-emerald-700" : "text-red-700";

  return (
    <div className="min-w-0 flex-1 border-line px-5 py-4 first:rounded-l-xl last:rounded-r-xl">
      <p className="text-[13px] leading-5 text-ink-soft">{label}</p>
      <p className={`mt-1 font-semibold leading-none tracking-[-0.02em] ${hero ? "text-[48px]" : "text-[26px]"}`}>
        {format(value)}
      </p>
      <p className={`mt-2 flex items-center gap-1 text-xs ${tone}`}>
        <Icon className="size-3.5 shrink-0" aria-hidden="true" strokeWidth={2} />
        {moved === null ? "no figure before" : moved === 0 ? "no change" : `${asPercent(Math.abs(moved))} ${moved > 0 ? "up on" : "down on"}`}
        {moved !== null && moved !== 0 ? <span className="text-ink-muted">the period before</span> : null}
      </p>
      {note ? <p className="mt-1 text-xs text-ink-muted">{note}</p> : null}
    </div>
  );
}

export type BarRow = { label: string; value: number; aside?: string };

/** A ranked list where the bar is the magnitude and the number is always printed beside it. */
export function BarList({ rows, unit, empty }: { rows: BarRow[]; unit: string; empty: string }) {
  const top = Math.max(...rows.map((row) => row.value), 1);
  if (rows.length === 0) return <p className="text-sm text-ink-soft">{empty}</p>;

  return (
    <ul className="space-y-2.5">
      {rows.map((row) => (
        <li key={row.label} className="group">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate" title={row.label}>{row.label}</span>
            <span className="shrink-0 tabular-nums text-ink-soft">
              <span className="font-medium text-ink">{row.value.toLocaleString("en-GB")}</span>
              {row.aside ? <span className="ml-2 text-xs text-ink-muted">{row.aside}</span> : null}
            </span>
          </div>
          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-canvas-soft">
            <div
              className="h-full rounded-r-[4px] bg-mauve transition-[filter] duration-100 group-hover:brightness-95"
              style={{ width: `${Math.max(2, (row.value / top) * 100)}%` }}
              role="img"
              aria-label={`${row.label}: ${row.value.toLocaleString("en-GB")} ${unit}`}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export type Step = { label: string; visitors: number; ofStart: number; lost: number; lostShare: number };

/** The path to a paid order, and the size of the gap at each step. */
export function CheckoutSteps({ steps }: { steps: Step[] }) {
  return (
    <ol className="space-y-1">
      {steps.map((step, index) => (
        <li key={step.label}>
          {index > 0 && step.lost > 0 ? (
            <p className="flex items-center gap-1.5 py-1.5 pl-1 text-xs text-red-700">
              <ArrowDown className="size-3.5 shrink-0" aria-hidden="true" strokeWidth={2} />
              <span className="font-medium tabular-nums">{step.lost.toLocaleString("en-GB")}</span>
              left here — {asPercent(step.lostShare)} of the step before
            </p>
          ) : null}
          <div className="flex items-center gap-3">
            <div className="h-7 min-w-0 flex-1 overflow-hidden rounded-md bg-canvas-soft">
              <div
                className="flex h-full items-center rounded-r-[4px] bg-mauve px-2.5"
                style={{ width: `${Math.max(step.ofStart * 100, 14)}%` }}
              >
                <span className="truncate text-xs font-medium text-white">{step.label}</span>
              </div>
            </div>
            <span className="w-24 shrink-0 text-right text-sm tabular-nums">
              <span className="font-medium">{step.visitors.toLocaleString("en-GB")}</span>
              <span className="ml-1.5 text-xs text-ink-muted">{asPercent(step.ofStart)}</span>
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}

/**
 * The three nested stages of one product's funnel. They are nested rather than side by side
 * because each one is a subset of the one before it, and darker reads as further along.
 */
export function ProductStages({ views, addedToCart, purchased, scale }: { views: number; addedToCart: number; purchased: number; scale: number }) {
  const width = (value: number) => `${Math.max((value / Math.max(scale, 1)) * 100, value > 0 ? 1.5 : 0)}%`;
  return (
    <div className="relative h-5 w-full min-w-24" role="img" aria-label={`${views} looked, ${addedToCart} added to cart, ${purchased} bought`}>
      <div className="absolute inset-y-0 left-0 rounded-[4px] bg-mauve-pale" style={{ width: width(views) }} />
      <div className="absolute inset-y-0 left-0 rounded-[4px] bg-[#c192ad]" style={{ width: width(addedToCart) }} />
      <div className="absolute inset-y-0 left-0 rounded-[4px] bg-mauve-deep" style={{ width: width(purchased) }} />
    </div>
  );
}

/** The key for the nested bars. Three steps of one hue, so it reads as an order, not a set. */
export function StagesKey() {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-soft">
      {[
        { tone: "bg-mauve-pale", label: "Looked" },
        { tone: "bg-[#c192ad]", label: "Added to cart" },
        { tone: "bg-mauve-deep", label: "Bought" },
      ].map(({ tone, label }) => (
        <li key={label} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={`size-2.5 rounded-[3px] ${tone}`} />
          {label}
        </li>
      ))}
    </ul>
  );
}

/** What the page watched happen before someone left. Evidence, worded as evidence. */
export function Reasons({ reasons }: { reasons: { label: string; count: number }[] }) {
  if (reasons.length === 0) return <span className="text-xs text-ink-muted">Nothing recorded</span>;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {reasons.map(({ label, count }) => (
        <li key={label} className="rounded-full bg-canvas-soft px-2 py-0.5 text-[11px] text-ink-soft">
          {label} <span className="font-medium tabular-nums text-ink">{count}</span>
        </li>
      ))}
    </ul>
  );
}
