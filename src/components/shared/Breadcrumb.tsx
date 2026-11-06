import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";

export function Breadcrumb({
  items,
  light = false,
}: {
  items: { label: string; href?: string }[];
  light?: boolean;
}) {
  const base = light ? "text-white/70" : "text-ink-muted";
  const current = light ? "text-white" : "text-ink";
  return (
    <nav aria-label="Breadcrumb" className={`flex items-center gap-1.5 text-xs ${base}`}>
      <Link href="/" className="flex items-center gap-1 hover:underline">
        <Home className="h-3 w-3" strokeWidth={1.5} />
        Home
      </Link>
      {items.map((item, i) => (
        <span key={item.label} className="flex items-center gap-1.5">
          <ChevronRight className="h-3 w-3" />
          {item.href && i < items.length - 1 ? (
            <Link href={item.href} className="hover:underline">
              {item.label}
            </Link>
          ) : (
            <span className={current}>{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
