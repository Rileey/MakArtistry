// Structured data is how Google turns a page into a rich result: a price and stock badge under
// a product, a star rating, a breadcrumb trail, the shop's name in a knowledge panel. It is
// invisible to readers, so it lives in one component rather than being scattered through markup.

/** Escapes the one sequence that could break out of a script tag. */
const safe = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");

export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return <script type="application/ld+json" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: safe(data) }} />;
}
