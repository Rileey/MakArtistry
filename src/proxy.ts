import { auth } from "@/auth";
import { NextResponse, type NextRequest } from "next/server";

/**
 * While the shop is being built the public site is hidden behind a holding page and only signed-in
 * staff see the real thing, so the site can be finished in production without customers walking
 * into half-built pages. Set SITE_LOCKED to anything but "true" (or remove it) to open the site.
 */
const locked = process.env.SITE_LOCKED === "true";

/**
 * Paths that stay reachable while the site is locked. Staff need a way in, so sign-in and password
 * recovery stay open; the cron route carries its own bearer secret and is not a way into the site.
 * Customer registration is deliberately absent — there is nothing to register for yet.
 */
const OPEN_PREFIXES = ["/coming-soon", "/login", "/forgot-password", "/reset-password", "/staff", "/api/auth", "/api/cron"];

const isOpen = (pathname: string) =>
  OPEN_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

const gate = auth((request) => {
  const { pathname } = request.nextUrl;
  const user = request.auth?.user;
  const isStaff = user?.userType === "STAFF" && user.status === "ACTIVE";

  if (pathname.startsWith("/admin")) {
    if (isStaff) return NextResponse.next();
    return NextResponse.redirect(new URL("/login", request.nextUrl.origin));
  }

  if (!locked || isStaff || isOpen(pathname)) return NextResponse.next();

  // An API asked for while the site is shut gets an honest refusal rather than a page of HTML.
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "The site is not open yet." }, { status: 503 });
  }

  // Rewritten rather than redirected, so the address bar keeps the URL that was asked for and the
  // shape of the real site is not given away by a redirect chain.
  const response = NextResponse.rewrite(new URL("/coming-soon", request.nextUrl.origin));
  response.headers.set("x-robots-tag", "noindex");
  return response;
});

export function proxy(request: NextRequest, context: { waitUntil?: (promise: Promise<unknown>) => void }) {
  // Once the site is open this runs on every request, so the session is only read when the answer
  // can actually depend on it: the admin area. Everything else is waved through untouched.
  if (!locked && !request.nextUrl.pathname.startsWith("/admin")) return NextResponse.next();
  return gate(request as Parameters<typeof gate>[0], context as Parameters<typeof gate>[1]);
}

export const config = {
  matcher: [
    // Everything but the static files and the metadata routes, which carry nothing private and are
    // wanted even while the site is shut (the holding page itself needs the image and the fonts).
    "/((?!_next/static|_next/image|images/|fonts/|favicon.ico|icon.svg|apple-icon|opengraph-image|manifest.webmanifest|robots.txt|sitemap.xml).*)",
  ],
};
