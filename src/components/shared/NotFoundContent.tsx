import Link from "next/link";
import { LogoMark } from "@/components/shared/Logo";

export function NotFoundContent() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-5 py-24 text-center">
      <LogoMark className="h-12 w-auto text-mauve" />
      <p className="mt-8 font-display text-6xl font-medium text-ink">404</p>
      <h1 className="mt-3 font-display text-2xl font-medium">Page not found</h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-soft">
        The page you&apos;re looking for doesn&apos;t exist or may have moved.
        Let&apos;s get you back to the art.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="bg-mauve px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-mauve-hover"
        >
          Back Home
        </Link>
        <Link
          href="/shop"
          className="border border-line-strong px-6 py-2.5 text-sm font-medium text-ink transition-colors hover:border-mauve hover:text-mauve"
        >
          Browse the Shop
        </Link>
      </div>
    </div>
  );
}
