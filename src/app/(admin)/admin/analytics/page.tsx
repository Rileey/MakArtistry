import Link from "next/link";
import { ChartNoAxesColumn, Eye, Globe2, Info } from "lucide-react";
import { AdminPageHeader, EmptyState, Panel, adminPanelClass, tableCellClass, tableRowClass } from "@/components/admin/AdminUI";
import { BarList, CheckoutSteps, ProductStages, Reasons, StagesKey, TrendStat, asPercent } from "@/components/admin/analytics/pieces";
import { VisitorsChart } from "@/components/admin/analytics/VisitorsChart";
import { formatKobo } from "@/lib/admin/format";
import { requirePermission } from "@/lib/auth/dal";
import { RANGES, getAnalyticsOverview, isRange, type RangeKey } from "@/lib/repositories/analytics";

export const metadata = { title: "Analytics" };
export const dynamic = "force-dynamic";

const DEVICE_NAMES: Record<string, string> = { mobile: "Phone", tablet: "Tablet", desktop: "Computer" };
const ERROR_NAMES: Record<string, string> = {
  out_of_stock: "Item had sold out",
  too_many_tries: "Too many attempts, slowed down",
  details_rejected: "Their details were refused",
  network: "The connection failed",
  unknown: "Something else",
};

/** Shown by every country name, so the table reads without a flag sprite. */
const countryName = (code: string) => {
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
};

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requirePermission("analytics.view");
  const { days: asked } = await searchParams;
  const days: RangeKey = isRange(Number(asked)) ? (Number(asked) as RangeKey) : 30;
  const data = await getAnalyticsOverview(days);

  const header = (
    <AdminPageHeader
      title="Analytics"
      description="Counted from this shop's own records, for the visitors who agreed to be counted. Google Analytics gets the same events when a measurement id is set."
    />
  );

  if (!data) {
    return (
      <div>
        {header}
        <section className={adminPanelClass}>
          <EmptyState
            icon={ChartNoAxesColumn}
            title="Measurement is not set up yet"
            description="The analytics table has not been created in this database. Run the pending migration and the figures will start appearing."
          />
        </section>
      </div>
    );
  }

  const { summary, byDay, countries, devices, referrers, pages, products, unseen, checkout, abandonment, recorded } = data;
  const topViews = Math.max(...products.map((row) => row.views), 1);
  // A product people look at and do not buy is the question worth asking; one that sells is not.
  const struggling = products.filter((row) => row.views >= 3 && row.purchased === 0);

  return (
    <div>
      {header}

      <nav aria-label="Time range" className="mb-5 flex flex-wrap gap-1.5">
        {Object.entries(RANGES).map(([value, label]) => {
          const current = Number(value) === days;
          return (
            <Link
              key={value}
              href={`/admin/analytics?days=${value}`}
              aria-current={current ? "page" : undefined}
              className={`press rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors duration-150 ${
                current ? "border-mauve bg-mauve text-white" : "border-line-strong bg-white text-ink-soft hover:bg-canvas-soft"
              }`}
            >
              {label}
            </Link>
          );
        })}
      </nav>

      {!recorded && (
        <p className="mb-5 flex items-start gap-2 rounded-xl border border-line bg-white px-4 py-3 text-sm text-ink-soft">
          <Info className="mt-0.5 size-4 shrink-0 text-mauve" aria-hidden="true" />
          Nothing has been recorded yet. Visitors are counted only after they accept the cookie
          notice on the shop, so the first figures appear once someone has.
        </p>
      )}

      <section className={`${adminPanelClass} grid grid-cols-2 divide-line max-sm:[&>*:nth-child(n+3)]:border-t max-sm:[&>*:nth-child(even)]:border-l sm:flex sm:divide-x`}>
        <TrendStat label="Visitors" value={summary.visitors.value} before={summary.visitors.before} hero />
        <TrendStat label="Pages opened" value={summary.pageViews.value} before={summary.pageViews.before} />
        <TrendStat label="Orders" value={summary.orders.value} before={summary.orders.before} />
        <TrendStat label="Sales" value={summary.revenue.value} before={summary.revenue.before} format={formatKobo} />
        <TrendStat
          label="Visitors who bought"
          value={Math.round(summary.conversion.value * 10_000)}
          before={Math.round(summary.conversion.before * 10_000)}
          format={(basisPoints) => asPercent(basisPoints / 10_000)}
        />
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Panel title="Visitors a day" description={`Each day of the last ${days} days, and the orders placed on it.`}>
          <VisitorsChart points={byDay} />
        </Panel>

        <Panel title="Where they are" description="One count per visit, not per page.">
          {countries.length ? (
            <ul className="space-y-3">
              {countries.map((row) => (
                <li key={row.country} className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate">{countryName(row.country)}</span>
                  <span className="shrink-0 tabular-nums">
                    <span className="font-medium">{row.visitors.toLocaleString("en-GB")}</span>
                    <span className="ml-2 text-xs text-ink-muted">
                      {row.orders ? `${row.orders} ${row.orders === 1 ? "order" : "orders"} · ${asPercent(row.conversion)}` : "no orders"}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={Globe2} title="No countries yet" description="The country comes from the visitor's network, never from an address." />
          )}
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel title="Most read pages">
          <BarList rows={pages.map((row) => ({ label: row.path, value: row.views, aside: `${row.visitors} people` }))} unit="page views" empty="No pages recorded yet." />
        </Panel>
        <Panel title="What they browse on">
          <BarList rows={devices.map((row) => ({ label: DEVICE_NAMES[row.label] ?? row.label, value: row.count }))} unit="visits" empty="No devices recorded yet." />
        </Panel>
        <Panel title="How they found the shop" description="The site they came from. Blank means they typed the address or came from a saved link.">
          <BarList rows={referrers.map((row) => ({ label: row.label, value: row.count }))} unit="visits" empty="No referrers recorded yet." />
        </Panel>
      </div>

      <section className={`${adminPanelClass} mt-6`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <div>
            <h2 className="text-[15px] font-semibold">Every product, looked at to bought</h2>
            <p className="mt-0.5 text-xs leading-5 text-ink-soft">
              The reasons are what the page watched happen before someone left — not why they left.
              A browser cannot know that. Read them as evidence.
            </p>
          </div>
          <StagesKey />
        </div>
        {products.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-ink-soft">
                  <th scope="col" className={`${tableCellClass} font-medium`}>Product</th>
                  <th scope="col" className={`${tableCellClass} w-[22%] font-medium`}>Stages</th>
                  <th scope="col" className={`${tableCellClass} text-right font-medium`}>Looked</th>
                  <th scope="col" className={`${tableCellClass} text-right font-medium`}>Added</th>
                  <th scope="col" className={`${tableCellClass} text-right font-medium`}>Bought</th>
                  <th scope="col" className={`${tableCellClass} text-right font-medium`}>Sales</th>
                  <th scope="col" className={`${tableCellClass} font-medium`}>What was seen before they left</th>
                </tr>
              </thead>
              <tbody>
                {products.map((row) => (
                  <tr key={row.slug} className={tableRowClass}>
                    <td className={tableCellClass}>
                      <Link href={`/shop/${row.slug}`} className="font-medium hover:text-mauve-deep">{row.title}</Link>
                    </td>
                    <td className={tableCellClass}>
                      <ProductStages views={row.views} addedToCart={row.addedToCart} purchased={row.purchased} scale={topViews} />
                    </td>
                    <td className={`${tableCellClass} text-right tabular-nums`}>{row.views.toLocaleString("en-GB")}</td>
                    <td className={`${tableCellClass} text-right tabular-nums`}>
                      {row.addedToCart.toLocaleString("en-GB")}
                      <span className="ml-1.5 text-xs text-ink-muted">{asPercent(row.addRate)}</span>
                    </td>
                    <td className={`${tableCellClass} text-right tabular-nums`}>
                      {row.purchased.toLocaleString("en-GB")}
                      <span className="ml-1.5 text-xs text-ink-muted">{asPercent(row.buyRate)}</span>
                    </td>
                    <td className={`${tableCellClass} text-right tabular-nums`}>{formatKobo(row.revenue)}</td>
                    <td className={tableCellClass}><Reasons reasons={row.reasons} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon={Eye} title="No product views yet" description="Each product appears here once someone has opened its page." />
        )}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel
          title="Looked at but never bought"
          description="Three or more people opened the page and nobody ordered. Start here."
        >
          {struggling.length ? (
            <ul className="space-y-3">
              {struggling.slice(0, 8).map((row) => (
                <li key={row.slug} className="border-b border-line pb-3 last:border-0 last:pb-0">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <Link href={`/shop/${row.slug}`} className="min-w-0 truncate font-medium hover:text-mauve-deep">{row.title}</Link>
                    <span className="shrink-0 text-xs tabular-nums text-ink-muted">
                      {row.views} looked · {row.addedToCart} added
                    </span>
                  </div>
                  <div className="mt-1.5"><Reasons reasons={row.reasons} /></div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-soft">Nothing is stuck. Every product with real interest has sold at least once.</p>
          )}
        </Panel>

        <Panel title="Never opened" description="Published, but nobody reached the page in this period. These are unseen rather than unwanted.">
          {unseen.length ? (
            <ul className="flex flex-wrap gap-1.5">
              {unseen.map((product) => (
                <li key={product.slug}>
                  <Link href={`/shop/${product.slug}`} className="press inline-block rounded-full border border-line px-2.5 py-1 text-[13px] text-ink-soft transition-colors hover:border-mauve hover:text-mauve-deep">
                    {product.title}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-soft">Every published product was opened at least once.</p>
          )}
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Panel title="Where the money stops" description="One count per visit at each step, so the drop between two steps is people, not clicks.">
          <CheckoutSteps steps={checkout} />
        </Panel>

        <Panel
          title="Left at checkout"
          description={`${abandonment.total.toLocaleString("en-GB")} ${abandonment.total === 1 ? "visit" : "visits"} reached checkout and left without ordering.`}
        >
          <div className="space-y-5">
            <div>
              <h3 className="text-[13px] font-medium">The field they were last in</h3>
              <p className="mb-2.5 text-xs text-ink-soft">Several people stopping on the same field usually means that field is the problem.</p>
              <BarList rows={abandonment.fields.map((row) => ({ label: row.field, value: row.count }))} unit="visits" empty="Nobody has left checkout yet." />
            </div>
            {abandonment.reasons.length ? (
              <div>
                <h3 className="text-[13px] font-medium">What had happened</h3>
                <div className="mt-2"><Reasons reasons={abandonment.reasons} /></div>
              </div>
            ) : null}
            {abandonment.errors.length ? (
              <div>
                <h3 className="text-[13px] font-medium">Errors they were shown</h3>
                <p className="mb-2.5 text-xs text-ink-soft">These are the only certain answers on this page: the shop refused the order and said why.</p>
                <BarList rows={abandonment.errors.map((row) => ({ label: ERROR_NAMES[row.kind] ?? row.kind, value: row.count }))} unit="times" empty="" />
              </div>
            ) : null}
          </div>
        </Panel>
      </div>
    </div>
  );
}
