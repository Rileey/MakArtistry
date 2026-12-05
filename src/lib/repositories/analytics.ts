import "server-only";
import { prisma } from "@/lib/db";
import { LEAVE_REASONS, type LeaveReason } from "@/lib/analytics/events";

// Reads the shop's own event rows into the handful of answers the dashboard asks for. Every figure
// here is counted from rows this site wrote; nothing comes from Google. Money is kobo until the
// page formats it.

export const RANGES = { 7: "Last 7 days", 30: "Last 30 days", 90: "Last 90 days" } as const;
export type RangeKey = keyof typeof RANGES;
export const isRange = (value: unknown): value is RangeKey => value === 7 || value === 30 || value === 90;

const since = (days: number) => new Date(Date.now() - days * 86_400_000);
const share = (part: number, whole: number) => (whole > 0 ? part / whole : 0);

/** The visit counts across the top of the page, each against the matching stretch before it. */
export async function getTrafficSummary(days: RangeKey) {
  const from = since(days);
  const before = since(days * 2);

  const [now, prior] = await Promise.all(
    [{ gte: from }, { gte: before, lt: from }].map(async (createdAt) => {
      const [visitors, pageViews, orders] = await Promise.all([
        prisma.analyticsEvent.findMany({ where: { createdAt }, distinct: ["sessionId"], select: { sessionId: true } }),
        prisma.analyticsEvent.count({ where: { createdAt, name: "page_view" } }),
        prisma.analyticsEvent.aggregate({ where: { createdAt, name: "purchase" }, _count: true, _sum: { value: true } }),
      ]);
      return { visitors: visitors.length, pageViews, orders: orders._count, revenue: orders._sum.value ?? 0 };
    }),
  );

  return {
    visitors: { value: now.visitors, before: prior.visitors },
    pageViews: { value: now.pageViews, before: prior.pageViews },
    orders: { value: now.orders, before: prior.orders },
    revenue: { value: now.revenue, before: prior.revenue },
    conversion: { value: share(now.orders, now.visitors), before: share(prior.orders, prior.visitors) },
  };
}

/** Visitors a day, for the chart. Days nobody came are still returned, so the line has no gaps. */
export async function getVisitorsByDay(days: RangeKey) {
  const rows = await prisma.$queryRaw<{ day: Date; visitors: bigint; orders: bigint }[]>`
    SELECT date_trunc('day', "createdAt") AS day,
           COUNT(DISTINCT "sessionId") AS visitors,
           COUNT(DISTINCT CASE WHEN "name" = 'purchase' THEN "sessionId" END) AS orders
    FROM "AnalyticsEvent"
    WHERE "createdAt" >= ${since(days)}
    GROUP BY 1 ORDER BY 1`;
  const counted = new Map(rows.map((row) => [row.day.toISOString().slice(0, 10), row]));
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(Date.now() - (days - 1 - index) * 86_400_000);
    const key = date.toISOString().slice(0, 10);
    const row = counted.get(key);
    return { date: key, visitors: Number(row?.visitors ?? 0), orders: Number(row?.orders ?? 0) };
  });
}

async function groupCount(days: RangeKey, column: "country" | "device" | "referrer") {
  const rows = await prisma.analyticsEvent.groupBy({
    by: [column],
    where: { createdAt: { gte: since(days) }, NOT: { [column]: null } },
    _count: { sessionId: true },
    orderBy: { _count: { sessionId: "desc" } },
    take: 12,
  });
  return rows.map((row) => ({ label: (row[column] as string | null) ?? "Unknown", count: row._count.sessionId }));
}

/** Where visitors are, split by distinct session rather than by event, so a browser counts once. */
export async function getCountries(days: RangeKey) {
  const rows = await prisma.$queryRaw<{ country: string; visitors: bigint; orders: bigint; revenue: bigint | null }[]>`
    SELECT "country",
           COUNT(DISTINCT "sessionId") AS visitors,
           COUNT(DISTINCT CASE WHEN "name" = 'purchase' THEN "sessionId" END) AS orders,
           COALESCE(SUM(CASE WHEN "name" = 'purchase' THEN "value" END), 0) AS revenue
    FROM "AnalyticsEvent"
    WHERE "createdAt" >= ${since(days)} AND "country" IS NOT NULL
    GROUP BY 1 ORDER BY visitors DESC LIMIT 12`;
  return rows.map((row) => ({
    country: row.country,
    visitors: Number(row.visitors),
    orders: Number(row.orders),
    revenue: Number(row.revenue ?? 0),
    conversion: share(Number(row.orders), Number(row.visitors)),
  }));
}

export const getDevices = (days: RangeKey) => groupCount(days, "device");
export const getReferrers = (days: RangeKey) => groupCount(days, "referrer");

/** The most read pages. */
export async function getPages(days: RangeKey) {
  const rows = await prisma.$queryRaw<{ path: string; views: bigint; visitors: bigint }[]>`
    SELECT "path", COUNT(*) AS views, COUNT(DISTINCT "sessionId") AS visitors
    FROM "AnalyticsEvent"
    WHERE "createdAt" >= ${since(days)} AND "name" = 'page_view' AND "path" <> ''
    GROUP BY 1 ORDER BY views DESC LIMIT 12`;
  return rows.map((row) => ({ path: row.path, views: Number(row.views), visitors: Number(row.visitors) }));
}

export type ProductFunnelRow = {
  slug: string;
  title: string;
  views: number;
  addedToCart: number;
  purchased: number;
  revenue: number;
  addRate: number;
  buyRate: number;
  /** Why the ones who left appear to have left, strongest signal first. */
  reasons: { reason: LeaveReason; label: string; count: number }[];
};

/**
 * Each product's path from being looked at to being bought, with the signals recorded for the
 * visitors who looked and did not buy. The signals are evidence, not a verdict: they say what the
 * browser saw happen, which is as close to "why" as measurement gets.
 */
export async function getProductFunnel(days: RangeKey): Promise<ProductFunnelRow[]> {
  const from = since(days);
  const [rows, reasonRows, products] = await Promise.all([
    prisma.$queryRaw<{ productSlug: string; views: bigint; added: bigint; purchased: bigint; revenue: bigint | null }[]>`
      SELECT "productSlug",
             COUNT(DISTINCT CASE WHEN "name" = 'view_item' THEN "sessionId" END) AS views,
             COUNT(DISTINCT CASE WHEN "name" = 'add_to_cart' THEN "sessionId" END) AS added,
             COUNT(DISTINCT CASE WHEN "name" = 'purchase' THEN "sessionId" END) AS purchased,
             COALESCE(SUM(CASE WHEN "name" = 'purchase' THEN "value" END), 0) AS revenue
      FROM "AnalyticsEvent"
      WHERE "createdAt" >= ${from} AND "productSlug" IS NOT NULL
      GROUP BY 1`,
    prisma.$queryRaw<{ productSlug: string; reason: string; count: bigint }[]>`
      SELECT "productSlug", "meta"->>'reason' AS reason, COUNT(DISTINCT "sessionId") AS count
      FROM "AnalyticsEvent"
      WHERE "createdAt" >= ${from} AND "name" = 'product_left'
        AND "productSlug" IS NOT NULL AND "meta"->>'reason' IS NOT NULL
      GROUP BY 1, 2`,
    prisma.product.findMany({ select: { slug: true, title: true } }),
  ]);

  const titles = new Map(products.map(({ slug, title }) => [slug, title]));
  const reasonsBySlug = new Map<string, ProductFunnelRow["reasons"]>();
  for (const row of reasonRows) {
    const reason = row.reason as LeaveReason;
    if (!(reason in LEAVE_REASONS)) continue;
    const list = reasonsBySlug.get(row.productSlug) ?? [];
    list.push({ reason, label: LEAVE_REASONS[reason], count: Number(row.count) });
    reasonsBySlug.set(row.productSlug, list);
  }

  return rows
    .map((row) => {
      const views = Number(row.views);
      const addedToCart = Number(row.added);
      const purchased = Number(row.purchased);
      return {
        slug: row.productSlug,
        title: titles.get(row.productSlug) ?? row.productSlug,
        views,
        addedToCart,
        purchased,
        revenue: Number(row.revenue ?? 0),
        addRate: share(addedToCart, views),
        buyRate: share(purchased, views),
        reasons: (reasonsBySlug.get(row.productSlug) ?? []).sort((a, b) => b.count - a.count).slice(0, 3),
      };
    })
    .filter(({ views }) => views > 0)
    .sort((a, b) => b.views - a.views);
}

/** The steps from seeing a product to paying, and how many fall away at each one. */
export async function getCheckoutFunnel(days: RangeKey) {
  const from = since(days);
  const steps = ["view_item", "add_to_cart", "begin_checkout", "add_shipping_info", "purchase"] as const;
  const labels: Record<(typeof steps)[number], string> = {
    view_item: "Viewed a product",
    add_to_cart: "Added to cart",
    begin_checkout: "Started checkout",
    add_shipping_info: "Filled in delivery",
    purchase: "Paid",
  };
  const counts = await Promise.all(
    steps.map(async (name) => (await prisma.analyticsEvent.findMany({ where: { createdAt: { gte: from }, name }, distinct: ["sessionId"], select: { sessionId: true } })).length),
  );
  const top = counts[0] || 0;
  return steps.map((name, index) => {
    const value = counts[index];
    const previous = index === 0 ? value : counts[index - 1];
    return {
      step: name,
      label: labels[name],
      visitors: value,
      ofStart: share(value, top),
      lost: Math.max(0, previous - value),
      lostShare: share(Math.max(0, previous - value), previous),
    };
  });
}

/**
 * What the people who reached checkout and left were last doing. The field they were on is the
 * single most useful thing a browser can record here: a pile-up on one field is a broken field.
 */
export async function getCheckoutAbandonment(days: RangeKey) {
  const from = since(days);
  const [fields, errors, reasonRows, total] = await Promise.all([
    prisma.$queryRaw<{ field: string; count: bigint }[]>`
      SELECT COALESCE("meta"->>'lastField', 'Nothing filled in') AS field, COUNT(DISTINCT "sessionId") AS count
      FROM "AnalyticsEvent"
      WHERE "createdAt" >= ${from} AND "name" = 'checkout_left'
      GROUP BY 1 ORDER BY count DESC LIMIT 10`,
    prisma.$queryRaw<{ kind: string; count: bigint }[]>`
      SELECT COALESCE("meta"->>'kind', 'unknown') AS kind, COUNT(*) AS count
      FROM "AnalyticsEvent"
      WHERE "createdAt" >= ${from} AND "name" = 'checkout_error'
      GROUP BY 1 ORDER BY count DESC LIMIT 10`,
    prisma.$queryRaw<{ reason: string; count: bigint }[]>`
      SELECT "meta"->>'reason' AS reason, COUNT(DISTINCT "sessionId") AS count
      FROM "AnalyticsEvent"
      WHERE "createdAt" >= ${from} AND "name" = 'checkout_left' AND "meta"->>'reason' IS NOT NULL
      GROUP BY 1 ORDER BY count DESC`,
    prisma.analyticsEvent.findMany({ where: { createdAt: { gte: from }, name: "checkout_left" }, distinct: ["sessionId"], select: { sessionId: true } }),
  ]);
  return {
    total: total.length,
    fields: fields.map((row) => ({ field: row.field, count: Number(row.count) })),
    errors: errors.map((row) => ({ kind: row.kind, count: Number(row.count) })),
    reasons: reasonRows
      .filter((row): row is { reason: LeaveReason; count: bigint } => row.reason in LEAVE_REASONS)
      .map((row) => ({ reason: row.reason, label: LEAVE_REASONS[row.reason], count: Number(row.count) })),
  };
}

/** Whether anything has been recorded yet, so an empty dashboard can say why it is empty. */
export const hasAnalytics = async () => (await prisma.analyticsEvent.count({ take: 1 })) > 0;

/** Keeps the table from growing without end. Called by the daily cron. */
export const removeOldAnalytics = (days = 180) =>
  prisma.analyticsEvent.deleteMany({ where: { createdAt: { lt: since(days) } } }).then(({ count }) => count);

/**
 * Published products nobody opened in the range. A product with no views is not unpopular; it is
 * unseen, and that is a different problem with a different fix, so it is counted separately.
 */
export async function getUnseenProducts(days: RangeKey) {
  const seen = await prisma.$queryRaw<{ productSlug: string }[]>`
    SELECT DISTINCT "productSlug" FROM "AnalyticsEvent"
    WHERE "createdAt" >= ${since(days)} AND "name" = 'view_item' AND "productSlug" IS NOT NULL`;
  const looked = new Set(seen.map((row) => row.productSlug));
  const published = await prisma.product.findMany({
    where: { status: "PUBLISHED" },
    select: { slug: true, title: true },
    orderBy: { title: "asc" },
  });
  return published.filter(({ slug }) => !looked.has(slug));
}

export type AnalyticsOverview = {
  summary: Awaited<ReturnType<typeof getTrafficSummary>>;
  byDay: Awaited<ReturnType<typeof getVisitorsByDay>>;
  countries: Awaited<ReturnType<typeof getCountries>>;
  devices: Awaited<ReturnType<typeof getDevices>>;
  referrers: Awaited<ReturnType<typeof getReferrers>>;
  pages: Awaited<ReturnType<typeof getPages>>;
  products: ProductFunnelRow[];
  unseen: Awaited<ReturnType<typeof getUnseenProducts>>;
  checkout: Awaited<ReturnType<typeof getCheckoutFunnel>>;
  abandonment: Awaited<ReturnType<typeof getCheckoutAbandonment>>;
  recorded: boolean;
};

/**
 * Everything the dashboard shows, in one pass. Returns null only when the table is not there yet,
 * so a shop that has not run the migration gets an explanation instead of a crash.
 */
export async function getAnalyticsOverview(days: RangeKey): Promise<AnalyticsOverview | null> {
  try {
    const [summary, byDay, countries, devices, referrers, pages, products, unseen, checkout, abandonment, recorded] = await Promise.all([
      getTrafficSummary(days),
      getVisitorsByDay(days),
      getCountries(days),
      getDevices(days),
      getReferrers(days),
      getPages(days),
      getProductFunnel(days),
      getUnseenProducts(days),
      getCheckoutFunnel(days),
      getCheckoutAbandonment(days),
      hasAnalytics(),
    ]);
    return { summary, byDay, countries, devices, referrers, pages, products, unseen, checkout, abandonment, recorded };
  } catch (error) {
    console.error("[analytics] Could not read the overview.", error);
    return null;
  }
}
