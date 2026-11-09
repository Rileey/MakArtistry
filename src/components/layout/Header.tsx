"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarDays,
  ChevronDown,
  Menu,
  Package,
  Search,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { Logo, LogoWordmark } from "@/components/shared/Logo";
import { useCart } from "@/components/cart/CartContext";
import { tagHref } from "@/lib/catalog";
import { defaultShopTags } from "@/lib/data/shop-tags";

type NavLink = { label: string; href: string };
type NavColumn = { eyebrow: string; links: NavLink[] };
type NavGroup = {
  label: string;
  href?: string;
  columns?: NavColumn[];
  actions?: { label: string; href: string; icon: "custom" | "shop" }[];
};

export type ShopMenu = { events: NavLink[]; collections: NavLink[] };

const DEFAULT_SHOP_MENU: ShopMenu = {
  events: defaultShopTags.filter(({ kind }) => kind === "event").map((tag) => ({ label: tag.name, href: tagHref(tag) })),
  collections: defaultShopTags.filter(({ kind }) => kind === "collection").map((tag) => ({ label: tag.name, href: tagHref(tag) })),
};

// Events and collections come from the admin, so the menu follows whatever is active there.
function shopGroup(menu: ShopMenu): NavGroup {
  return {
    label: "SHOP",
    columns: [
      {
        eyebrow: "BY CATEGORY",
        links: [
          { label: "Boxes & Packaging", href: "/shop/category/boxes-and-packaging" },
          { label: "Cards & Prints", href: "/shop/category/cards-and-prints" },
          { label: "Journals", href: "/shop/category/journals" },
          { label: "Digital Design", href: "/shop#digital-design" },
        ],
      },
      { eyebrow: "BY EVENTS", links: menu.events },
      { eyebrow: "BY COLLECTION", links: [{ label: "Custom Order", href: "/custom-order" }, ...menu.collections] },
    ],
    actions: [
      { label: "CUSTOM ORDER", href: "/custom-order", icon: "custom" },
      { label: "GO TO SHOP PAGE", href: "/shop", icon: "shop" },
    ],
  };
}

const OTHER_GROUPS: NavGroup[] = [
  { label: "GET INSPIRED", href: "/get-inspired" },
  {
    label: "ABOUT US",
    columns: [
      {
        eyebrow: "MAK ARTISTRY",
        links: [
          { label: "Our Story", href: "/our-story" },
          { label: "Inside Our Mind", href: "/blog" },
          { label: "FAQs", href: "/faq" },
          { label: "Contact us", href: "/contact" },
        ],
      },
    ],
  },
];

function ActionIcon({ type }: { type: "custom" | "shop" }) {
  const Icon = type === "custom" ? Package : Sparkles;
  return (
    <span className="flex size-8 items-center justify-center rounded-full border border-current/20">
      <Icon className={type === "shop" ? "size-4 -rotate-12" : "size-4"} strokeWidth={1.4} />
    </span>
  );
}

// Opens on hover with a short delay, so a passing pointer does not flicker the menu.
function useHoverOpen() {
  const [open, setOpen] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const schedule = (next: boolean, delay: number) => {
    if (timeout.current) clearTimeout(timeout.current);
    timeout.current = setTimeout(() => setOpen(next), delay);
  };
  return { open, setOpen, enter: () => schedule(true, 110), leave: () => schedule(false, 130) };
}

function AccountDropdown({ transparent }: { transparent: boolean }) {
  const { open, setOpen, enter, leave } = useHoverOpen();

  return (
    <div className="relative hidden items-center sm:flex" onMouseEnter={enter} onMouseLeave={leave}>
      <button
        aria-label="Account"
        aria-expanded={open}
        aria-haspopup="true"
        className="rounded-full p-2 transition-all duration-150 hover:scale-95 hover:text-mauve"
        onClick={() => setOpen((o) => !o)}
        onFocus={enter}
        onBlur={leave}
      >
        <User className="size-5" strokeWidth={1.5} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.985 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className={`absolute left-1/2 top-[calc(100%+1.05rem)] z-50 w-max -translate-x-1/2 rounded-b-lg border px-4 py-2 font-body capitalize shadow-[0_24px_60px_rgba(17,12,12,0.13)] backdrop-blur-xl ${
              transparent
                ? "border-x-canvas/70 border-b-canvas/70 border-t-transparent bg-transparent text-canvas"
                : "border-transparent bg-canvas/78 text-ink"
            }`}
          >
            <div className="flex flex-col text-xs lg:text-sm">
              <Link
                href="/login"
                className="flex origin-left shrink-0 py-1 font-medium transition duration-200 hover:scale-90 hover:text-mauve"
                onClick={() => setOpen(false)}
              >
                Login
              </Link>
              <Link
                href="/register"
                className="flex origin-left shrink-0 py-1 font-medium transition duration-200 hover:scale-90 hover:text-mauve"
                onClick={() => setOpen(false)}
              >
                Sign Up
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Dropdown({ group, transparent }: { group: NavGroup; transparent: boolean }) {
  const { open, setOpen, enter, leave } = useHoverOpen();
  const isShop = group.label === "SHOP";

  return (
    <div className="relative flex items-center" onMouseEnter={enter} onMouseLeave={leave}>
      <button
        className="flex origin-center items-center gap-1 rounded-full p-2 text-sm font-medium uppercase transition-all duration-150 hover:scale-95"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
        onFocus={enter}
        onBlur={leave}
      >
        {group.label}
        <ChevronDown className={`size-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`} strokeWidth={1.5} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.985 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className={`absolute left-1/2 top-[calc(100%+1.05rem)] z-50 -translate-x-1/2 rounded-b-lg border px-4 py-3 font-body capitalize shadow-[0_24px_60px_rgba(17,12,12,0.13)] backdrop-blur-xl ${
              transparent
                ? "border-x-canvas/70 border-b-canvas/70 border-t-transparent bg-transparent text-canvas"
                : "border-transparent bg-canvas/78 text-ink"
            } ${isShop ? "w-max pr-4" : "w-56"}`}
          >
            {isShop ? (
              <div className="flex flex-col rounded-b-lg px-1 py-1 text-xs lg:text-sm">
                <div className="flex flex-row gap-8 px-2 pb-2 pt-1">
                  {group.columns?.filter(({ links }) => links.length > 0).map((column) => (
                    <div key={column.eyebrow} className="flex min-w-28 flex-col gap-1 py-1">
                      <div className="py-2">
                        <h2 className="text-xs font-medium uppercase opacity-50">{column.eyebrow}</h2>
                      </div>
                      {column.links.map((item) => (
                        <Link
                          key={item.label}
                          href={item.href}
                          className="flex origin-left shrink-0 py-1 font-medium transition duration-200 hover:scale-90 hover:text-mauve"
                          onClick={() => setOpen(false)}
                        >
                          {item.label}
                        </Link>
                      ))}
                      {column.eyebrow === "BY EVENTS" && (
                        <div className="mt-2 flex items-center gap-1 text-[10px] uppercase opacity-55">
                          <CalendarDays className="size-3" strokeWidth={1.5} />
                          Seasonal picks
                        </div>
                      )}
                    </div>
                  ))}
                  <div className="flex h-full flex-col gap-4 px-2 py-1 pt-8">
                    {group.actions?.map((action) => (
                      <Link
                        key={action.label}
                        href={action.href}
                        className="flex origin-left shrink-0 flex-row items-center gap-1.5 py-1 text-sm font-medium uppercase leading-tight transition duration-200 hover:scale-90 hover:text-mauve"
                        onClick={() => setOpen(false)}
                      >
                        <ActionIcon type={action.icon} />
                        {action.label}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col rounded-b-lg px-4 py-2 text-xs lg:text-sm">
                {group.columns?.flatMap((column) => column.links).map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="flex origin-left shrink-0 py-1 font-medium transition duration-200 hover:scale-90 hover:text-mauve"
                    onClick={() => setOpen(false)}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Header({ showAdminLink = false, shopMenu = DEFAULT_SHOP_MENU }: { showAdminLink?: boolean; shopMenu?: ShopMenu }) {
  const NAV = [shopGroup(shopMenu), ...OTHER_GROUPS];
  const { count, open: openCart } = useCart();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const heroRoutes = ["/", "/our-story", "/contact", "/get-inspired"];
  const overHero = heroRoutes.includes(pathname) && !scrolled;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen || searchOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen, searchOpen]);

  return (
    <>
      <header
      className={`fixed inset-x-0 top-0 z-50 font-body transition-all duration-500 ${
        scrolled
          ? "bg-canvas/92 text-ink shadow-[0_10px_28px_rgba(35,31,30,0.06)] backdrop-blur-xl"
          : overHero
            ? "bg-transparent text-canvas ring-1 ring-canvas/60"
            : "bg-canvas/72 text-ink backdrop-blur-xl"
      }`}
    >
      <div className="mx-auto grid h-[72px] grid-cols-[auto_1fr_auto] items-center gap-3 px-4 md:px-8 lg:grid-cols-[1fr_auto_1fr] lg:px-12">
        <Link
          href="/"
          className="min-w-0 justify-self-start transition-transform duration-300 hover:scale-[0.98]"
          aria-label="Mak Artistry home"
        >
          <Logo className="hidden md:block" />
          <LogoWordmark className="md:hidden" />
        </Link>

        <nav className="hidden items-center justify-center gap-1 text-sm font-medium uppercase leading-normal lg:flex" aria-label="Primary">
          {showAdminLink && (
            <Link
              href="/admin"
              className="flex gap-1 px-4 py-2 font-normal transition-all duration-500 ease-out hover:scale-95 hover:text-mauve"
            >
              ADMIN
            </Link>
          )}
          {NAV.map((group) =>
            group.href ? (
              <Link
                key={group.label}
                href={group.href}
                className="flex gap-1 px-4 py-2 font-normal transition-all duration-500 ease-out hover:scale-95 hover:text-mauve"
              >
                {group.label}
              </Link>
            ) : (
              <Dropdown key={group.label} group={group} transparent={overHero} />
            )
          )}
        </nav>

        <div className="flex min-w-0 items-center justify-end gap-1 justify-self-end sm:gap-2">
          <button
            aria-label="Search"
            className="hidden rounded-full p-2 transition-all duration-150 hover:scale-95 hover:text-mauve sm:block"
            onClick={() => setSearchOpen(true)}
          >
            <Search className="size-5" strokeWidth={1.5} />
          </button>
          <AccountDropdown transparent={overHero} />
          <button
            aria-label={`Shopping cart, ${count} items`}
            className="relative rounded-full p-2 transition-all duration-150 hover:scale-95 hover:text-mauve"
            onClick={openCart}
          >
            <ShoppingBag className="size-5" strokeWidth={1.5} />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-mauve px-1 text-[10px] font-medium text-white">
                {count}
              </span>
            )}
          </button>
          <button
            aria-label="Open navigation"
            className="inline-flex size-10 items-center justify-center rounded-full transition-colors hover:text-mauve lg:hidden"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="size-5" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </header>

      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="fixed inset-0 z-[60] bg-charcoal/30 backdrop-blur-sm"
            onClick={() => setSearchOpen(false)}
          >
            <motion.div
              initial={{ y: -24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -16, opacity: 0 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="bg-transparent px-6 py-4 text-white outline outline-white/20 shadow-[0_18px_50px_rgba(17,12,12,0.14)] backdrop-blur-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <form className="mx-auto flex max-w-5xl items-center gap-4" action="/shop">
                <Search className="size-5 shrink-0" strokeWidth={1.5} />
                <input
                  name="q"
                  type="search"
                  autoFocus
                  aria-label="Search"
                  placeholder="Search"
                  className="h-12 flex-1 bg-transparent text-base outline-none placeholder:text-white"
                />
                <button
                  type="button"
                  aria-label="Close search"
                  onClick={() => setSearchOpen(false)}
                  className="p-1 transition-colors hover:text-mauve"
                >
                  <X className="size-5" strokeWidth={1.5} />
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}

        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-[1000] bg-charcoal/45 backdrop-blur-lg lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", stiffness: 260, damping: 32 }}
            className="fixed inset-y-0 left-0 z-[1001] flex w-[86vw] min-w-[280px] max-w-[420px] flex-col bg-canvas px-5 py-5 text-ink shadow-[22px_0_55px_rgba(17,12,12,0.22)] lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-12 shrink-0 items-center justify-between border-b border-line/80 pb-3">
              <LogoWordmark className="text-ink" />
              <button
                aria-label="Close navigation"
                className="inline-flex size-10 items-center justify-center rounded-full transition-colors hover:text-mauve"
                onClick={() => setMobileOpen(false)}
              >
                <X className="size-6" strokeWidth={1.5} />
              </button>
            </div>
            <nav className="mt-6 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto pb-8 font-medium uppercase" aria-label="Mobile">
              {showAdminLink && (
                <motion.div
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.08 }}
                >
                  <Link
                    href="/admin"
                    className="block origin-left py-3 text-base transition-all hover:scale-95 hover:text-mauve"
                    onClick={() => setMobileOpen(false)}
                  >
                    ADMIN
                  </Link>
                </motion.div>
              )}
              {NAV.map((group, gi) => (
                <motion.div
                  key={group.label}
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.08 + (gi + (showAdminLink ? 1 : 0)) * 0.05 }}
                >
                  {group.href ? (
                    <Link
                      href={group.href}
                      className="block origin-left py-3 text-base transition-all hover:scale-95 hover:text-mauve"
                      onClick={() => setMobileOpen(false)}
                    >
                      {group.label}
                    </Link>
                  ) : (
                    <details className="group py-3">
                      <summary className="flex cursor-pointer list-none items-center justify-between text-base">
                        {group.label}
                        <ChevronDown className="size-5 transition-transform group-open:rotate-180" strokeWidth={1.5} />
                      </summary>
                      <div className="mt-2 flex flex-col gap-3 pl-4 text-sm capitalize">
                        {group.columns?.filter(({ links }) => links.length > 0).map((column) => (
                          <div key={column.eyebrow}>
                            {group.label === "SHOP" && (
                              <p className="mb-1 text-[10px] uppercase tracking-[0.12em] text-ink-muted">{column.eyebrow}</p>
                            )}
                            {column.links.map((item) => (
                              <Link
                                key={item.label}
                                href={item.href}
                                className="block origin-left py-1 text-ink-soft transition-all hover:scale-95 hover:text-mauve"
                                onClick={() => setMobileOpen(false)}
                              >
                                {item.label}
                              </Link>
                            ))}
                          </div>
                        ))}
                        {group.actions?.map((action) => (
                          <Link
                            key={action.label}
                            href={action.href}
                            className="inline-flex origin-left items-center gap-2 py-1 text-xs font-semibold uppercase text-ink transition-all hover:scale-95 hover:text-mauve"
                            onClick={() => setMobileOpen(false)}
                          >
                            <ActionIcon type={action.icon} />
                            {action.label}
                          </Link>
                        ))}
                      </div>
                    </details>
                  )}
                </motion.div>
              ))}
              <Link
                href="/blog"
                className="block origin-left py-3 text-base transition-all hover:scale-95 hover:text-mauve"
                onClick={() => setMobileOpen(false)}
              >
                Inside Our Mind
              </Link>
              <div className="mt-4 flex flex-col gap-1 border-t border-line/80 pt-4">
                <Link
                  href="/login"
                  className="flex origin-left items-center gap-2 py-2 text-sm transition-all hover:scale-95 hover:text-mauve"
                  onClick={() => setMobileOpen(false)}
                >
                  <User className="size-4" strokeWidth={1.5} />
                  Login
                </Link>
                <Link
                  href="/register"
                  className="block origin-left py-2 text-sm transition-all hover:scale-95 hover:text-mauve"
                  onClick={() => setMobileOpen(false)}
                >
                  Sign Up
                </Link>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
