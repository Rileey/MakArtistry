"use client";

import { useCallback, useMemo, useRef, useState } from "react";

// Visitors a day, with orders as a second small chart beneath rather than a second scale on the
// same one: a few orders against a few hundred visits on one axis would either flatten the orders
// into the baseline or lie about the visits. Two charts, one row of dates, no distortion.
//
// The marks are SVG and stretch to the panel's width; every piece of text is HTML outside the SVG,
// so nothing is stretched with it. Columns are HTML too, which keeps their rounded tops true.

export type DayPoint = { date: string; visitors: number; orders: number };

const PLOT_HEIGHT = 168;
const STRIP_HEIGHT = 44;

/** Clean round numbers for the axis: 0 / 20 / 40 rather than 0 / 17 / 34. */
function ceilNice(value: number) {
  if (value <= 4) return 4;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  return Math.ceil(value / magnitude) * magnitude;
}

const dayLabel = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export function VisitorsChart({ points }: { points: DayPoint[] }) {
  const [at, setAt] = useState<number | null>(null);
  const plot = useRef<HTMLDivElement>(null);

  const top = useMemo(() => ceilNice(Math.max(...points.map((p) => p.visitors), 1)), [points]);
  const ordersTop = useMemo(() => Math.max(...points.map((p) => p.orders), 1), [points]);
  const span = Math.max(points.length - 1, 1);

  // 0–100 in both directions; the SVG is stretched to the panel, so the numbers stay simple.
  const xy = (index: number, visitors: number) => `${(index / span) * 100},${100 - (visitors / top) * 100}`;
  const line = points.map((point, index) => xy(index, point.visitors)).join(" ");
  const area = `0,100 ${line} 100,100`;

  const find = useCallback(
    (event: React.PointerEvent) => {
      const box = plot.current?.getBoundingClientRect();
      if (!box || box.width === 0) return;
      const ratio = (event.clientX - box.left) / box.width;
      setAt(Math.min(points.length - 1, Math.max(0, Math.round(ratio * span))));
    },
    [points.length, span],
  );

  const hovered = at === null ? null : points[at];
  // Keep the readout inside the panel at both ends.
  const side = at !== null && at / span > 0.6 ? "right" : "left";

  return (
    <figure
      className="m-0"
      onPointerMove={find}
      onPointerLeave={() => setAt(null)}
      onFocus={find as unknown as React.FocusEventHandler}
    >
      <div className="flex gap-2">
        {/* The axis is HTML so the digits are never stretched with the plot. */}
        <div className="relative w-9 shrink-0" style={{ height: PLOT_HEIGHT }} aria-hidden="true">
          {[top, Math.round(top / 2), 0].map((tick, index) => (
            <span
              key={tick}
              className="absolute right-0 -translate-y-1/2 text-[11px] tabular-nums text-ink-muted"
              style={{ top: `${index * 50}%` }}
            >
              {tick.toLocaleString("en-GB")}
            </span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div ref={plot} className="relative" style={{ height: PLOT_HEIGHT }}>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full overflow-visible" role="presentation">
              {[0, 50, 100].map((y) => (
                <line key={y} x1="0" y1={y} x2="100" y2={y} stroke="var(--mak-border)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
              ))}
              <polygon points={area} fill="var(--mak-accent)" fillOpacity="0.1" />
              <polyline
                points={line}
                fill="none"
                stroke="var(--mak-accent)"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            {/* The last value is the one worth labelling; the rest are on the axis and in the readout. */}
            <span
              className="pointer-events-none absolute -translate-x-full -translate-y-1/2 pr-1.5 text-[11px] font-medium tabular-nums text-mauve-deep"
              style={{ left: "100%", top: `${100 - (points[points.length - 1].visitors / top) * 100}%` }}
            >
              {points[points.length - 1].visitors.toLocaleString("en-GB")}
            </span>

            {hovered ? (
              <>
                <div
                  className="pointer-events-none absolute inset-y-0 w-px bg-mauve/35"
                  style={{ left: `${((at ?? 0) / span) * 100}%` }}
                  aria-hidden="true"
                />
                <span
                  className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-mauve ring-2 ring-white"
                  style={{ left: `${((at ?? 0) / span) * 100}%`, top: `${100 - (hovered.visitors / top) * 100}%` }}
                  aria-hidden="true"
                />
                <div
                  role="status"
                  className="pointer-events-none absolute top-1 z-10 min-w-36 rounded-lg border border-line bg-white/95 px-3 py-2 text-xs shadow-[0_8px_24px_-8px_rgb(34_33_33/0.3)] backdrop-blur-sm"
                  style={side === "left" ? { left: `calc(${((at ?? 0) / span) * 100}% + 10px)` } : { right: `calc(${100 - ((at ?? 0) / span) * 100}% + 10px)` }}
                >
                  <p className="text-ink-soft">{dayLabel(hovered.date)}</p>
                  <p className="mt-1 flex items-center gap-2">
                    <span aria-hidden="true" className="h-0.5 w-3 rounded-full bg-mauve" />
                    <span className="font-semibold tabular-nums text-ink">{hovered.visitors.toLocaleString("en-GB")}</span>
                    <span className="text-ink-soft">visitors</span>
                  </p>
                  <p className="mt-0.5 flex items-center gap-2">
                    <span aria-hidden="true" className="h-0.5 w-3 rounded-full bg-mauve-deep" />
                    <span className="font-semibold tabular-nums text-ink">{hovered.orders.toLocaleString("en-GB")}</span>
                    <span className="text-ink-soft">{hovered.orders === 1 ? "order" : "orders"}</span>
                  </p>
                </div>
              </>
            ) : null}
          </div>

          <div className="mt-3 flex items-end gap-px" style={{ height: STRIP_HEIGHT }} aria-hidden="true">
            {points.map((point, index) => (
              <span
                key={point.date}
                className={`min-w-0 flex-1 rounded-t-[4px] transition-colors duration-100 ${point.orders ? "bg-mauve-deep" : "bg-line"} ${at === index ? "opacity-100" : "opacity-85"}`}
                style={{ height: point.orders ? `${Math.max(8, (point.orders / ordersTop) * 100)}%` : "2px" }}
              />
            ))}
          </div>
          <p className="mt-1 text-[11px] text-ink-muted">Orders a day</p>

          <div className="mt-1 flex justify-between text-[11px] text-ink-muted">
            <span>{dayLabel(points[0].date)}</span>
            <span>{dayLabel(points[points.length - 1].date)}</span>
          </div>
        </div>
      </div>

      <figcaption className="sr-only">
        Visitors and orders a day.{" "}
        {points.map((point) => `${dayLabel(point.date)}: ${point.visitors} visitors, ${point.orders} orders.`).join(" ")}
      </figcaption>
    </figure>
  );
}
