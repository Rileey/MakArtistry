import Link from "next/link";
import { CrumbChevronIcon, CrumbHomeIcon } from "@/components/shared/GradientIcons";
import { getPageHeader } from "@/lib/repositories/site-content";
import { PublicEditLink } from "@/components/admin/PublicEditControls";

// Banner + breadcrumb layout from the original contact-us/custom-order pages.
export async function PageHero({
  title,
  subtitle,
  crumbs,
  image = "/images/01JX68RBSP3GK9YPGB9APJXG67.webp",
  pageKey,
}: {
  title: string;
  subtitle: string;
  crumbs: { label: string; href?: string }[];
  image?: string;
  pageKey?: string;
}) {
  const managed = pageKey ? await getPageHeader(pageKey) : null;
  const displayTitle = managed?.title || title;
  const displaySubtitle = managed?.subtitle || subtitle;
  const displayImage = managed?.image || image;
  return (
    <div
      className="relative flex h-64 w-full items-center justify-between bg-charcoal/60 bg-cover bg-bottom bg-no-repeat pt-16 bg-blend-overlay sm:h-72 md:h-80 xl:h-96"
      style={{ backgroundImage: `linear-gradient(rgba(34,33,33,${(managed?.overlay ?? 0) / 100}), rgba(34,33,33,${(managed?.overlay ?? 0) / 100})), url('${displayImage}')`, backgroundPosition: `${managed?.focalX ?? 50}% ${managed?.focalY ?? 100}%` }}
    >
      {pageKey && (
        <PublicEditLink
          capability="siteContent"
          href={managed?.adminEditHref ?? `/admin/site-content#page-header-${pageKey}`}
          label={`Edit ${title} page header`}
          className="absolute right-5 top-20 sm:right-8"
        />
      )}
      <div className="mx-auto inline-flex w-full flex-col items-start gap-4 px-8 sm:px-16 md:px-20">
        <nav aria-label="Breadcrumb" className="flex flex-col items-start gap-4">
          <ol className="inline-flex items-center space-x-1">
            <li className="inline-flex items-center">
              <Link
                href="/"
                aria-label="Home"
                className="inline-flex items-center gap-1 text-xs text-canvas/90 underline-offset-2 hover:text-champagne hover:underline md:text-sm"
              >
                <CrumbHomeIcon className="h-5 w-5" />
              </Link>
            </li>
            {crumbs.map((crumb) => (
              <li key={crumb.label} aria-current={crumb.href ? undefined : "page"}>
                <div className="flex items-end">
                  <CrumbChevronIcon className="h-4 w-4" />
                  {crumb.href ? (
                    <Link
                      href={crumb.href}
                      className="ms-0.5 text-xs text-canvas/90 underline-offset-2 hover:text-champagne hover:underline md:ms-1 md:text-sm"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="ms-0.5 text-xs font-medium text-canvas md:ms-1 md:text-sm">
                      {crumb.label}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </nav>
        <div className="flex flex-col items-start gap-2 font-display text-canvas">
          <h1 className="text-[36px] font-[450] leading-none tracking-tight text-inherit md:text-[48px] md:font-[425] lg:text-[56px]">
            {displayTitle}
          </h1>
          <p className="font-body text-sm font-normal text-inherit md:text-base">{displaySubtitle}</p>
        </div>
      </div>
    </div>
  );
}
