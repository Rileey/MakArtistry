import Image from "next/image";
import Link from "next/link";
import { formatNaira } from "@/lib/data/products";
import type { Product } from "@/lib/types";

/**
 * Links between the variants of one product. Each variant sells under its own slug, so this is a
 * list of links rather than a control: the price, gallery and options all belong to the page.
 */
export function VariantSwitcher({ product }: { product: Product }) {
  const group = product.variantGroup ?? [];
  if (group.length < 2) return null;

  return (
    <nav aria-label="Variants" className="mt-6">
      <p className="text-xs font-medium uppercase tracking-wide text-ink-soft">Choose a variant</p>
      <ul className="mt-2.5 flex flex-wrap gap-2.5">
        {group.map((variant) => {
          const current = variant.slug === product.slug;
          return (
            <li key={variant.slug}>
              <Link
                href={`/shop/${variant.slug}`}
                aria-current={current ? "page" : undefined}
                className={`flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition-colors duration-150 ${
                  current ? "border-mauve bg-mauve-pale/40" : "border-line bg-surface hover:border-line-strong"
                }`}
              >
                {variant.image && (
                  <span className="relative size-10 shrink-0 overflow-hidden rounded-md bg-canvas-soft">
                    <Image src={variant.image} alt="" fill sizes="40px" className="object-cover" />
                  </span>
                )}
                <span className="min-w-0">
                  <span className={`block truncate text-sm ${current ? "font-medium text-mauve-deep" : "text-ink"}`}>{variant.title}</span>
                  <span className="block text-xs text-ink-muted">
                    {!variant.available ? "Unavailable" : variant.price == null ? "On request" : formatNaira(variant.price)}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
