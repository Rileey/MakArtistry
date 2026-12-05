"use client";

import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "framer-motion";
import {
  ChartNoAxesColumn, ExternalLink, Images, Inbox, LayoutDashboard, LayoutList, MessageSquareText, LogOut, Menu, Newspaper, Package, PanelsTopLeft,
  PencilRuler, ScrollText, ShieldCheck, ShoppingBag, Tags, Users, X, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/shared/Logo";
import { initials } from "@/lib/admin/format";
import type { PermissionKey } from "@/lib/auth/permissions";

type Destination = { href: string; label: string; permission: PermissionKey; icon: LucideIcon };

const navigation: { heading?: string; items: Destination[] }[] = [
  {
    items: [
      { href: "/admin", label: "Dashboard", permission: "dashboard.view", icon: LayoutDashboard },
      { href: "/admin/analytics", label: "Analytics", permission: "analytics.view", icon: ChartNoAxesColumn },
    ],
  },
  {
    heading: "Sales",
    items: [
      { href: "/admin/orders", label: "Orders", permission: "orders.view", icon: ShoppingBag },
      { href: "/admin/custom-orders", label: "Custom orders", permission: "custom_orders.view", icon: PencilRuler },
      { href: "/admin/contacts", label: "Contacts", permission: "contacts.view", icon: Inbox },
    ],
  },
  {
    heading: "Catalogue",
    items: [
      { href: "/admin/products", label: "Products", permission: "products.view", icon: Package },
      { href: "/admin/categories", label: "Categories", permission: "categories.manage", icon: Tags },
      { href: "/admin/reviews", label: "Reviews", permission: "products.update", icon: MessageSquareText },
    ],
  },
  {
    heading: "Content",
    items: [
      { href: "/admin/blog", label: "Blog", permission: "blog.view", icon: Newspaper },
      { href: "/admin/media", label: "Media", permission: "media.view", icon: Images },
      { href: "/admin/content", label: "Page content", permission: "site_content.view", icon: LayoutList },
      { href: "/admin/site-content", label: "Slides & banners", permission: "site_content.view", icon: PanelsTopLeft },
    ],
  },
  {
    heading: "Team",
    items: [
      { href: "/admin/users", label: "Staff", permission: "users.view", icon: Users },
      { href: "/admin/roles", label: "Roles", permission: "roles.manage", icon: ShieldCheck },
      { href: "/admin/audit-log", label: "Audit log", permission: "audit_log.view", icon: ScrollText },
    ],
  },
];

// Critically damped: the indicator and sheet settle without bouncing.
const settle = { type: "spring", bounce: 0, duration: 0.35 } as const;
const DRAWER_WIDTH = 288;
const DECELERATION = 0.998;

type SidebarProps = {
  name: string | null;
  email: string;
  permissions: PermissionKey[];
  signOutAction: () => Promise<void>;
};

function SidebarBody({ name, email, permissions, signOutAction, instance, onNavigate }: SidebarProps & { instance: string; onNavigate?: () => void }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/admin" ? pathname === href : pathname.startsWith(href));
  return (
    <>
      <nav aria-label="Admin navigation" className="flex-1 space-y-5 overflow-y-auto px-3 py-2">
        {navigation.map(({ heading, items }) => {
          const allowed = items.filter(({ permission }) => permissions.includes(permission));
          if (!allowed.length) return null;
          return (
            <div key={heading ?? "overview"}>
              {heading && <p className="mb-1 px-2.5 text-[11px] font-medium tracking-[0.02em] text-white/45">{heading}</p>}
              <ul className="space-y-0.5">
                {allowed.map(({ href, label, icon: Icon }) => {
                  const active = isActive(href);
                  return (
                    <li key={href}>
                      <Link href={href} onClick={onNavigate} aria-current={active ? "page" : undefined} className={`press relative flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm transition-colors duration-150 ${active ? "font-medium text-white" : "text-white/70 hover:text-white"}`}>
                        {active && <motion.span layoutId={`admin-nav-${instance}`} transition={settle} className="absolute inset-0 rounded-lg bg-white/12" />}
                        <Icon className="relative size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                        <span className="relative">{label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
      <div className="border-t border-white/10 p-3">
        <Link href="/" target="_blank" className="press mb-1 flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm text-white/70 transition-colors hover:text-white">
          <ExternalLink className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          View store
        </Link>
        <div className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5">
          <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-mauve text-[11px] font-semibold text-white">{initials(name, email)}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium leading-tight text-white">{name ?? "Staff member"}</p>
            <p className="truncate text-xs leading-tight text-white/55">{email}</p>
          </div>
          <form action={signOutAction}>
            <button aria-label="Log out" title="Log out" className="flex size-7 items-center justify-center rounded-md text-white/60 transition-colors hover:bg-white/10 hover:text-white">
              <LogOut className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    </>
  );
}

export function AdminSidebar(props: SidebarProps) {
  return (
    <aside className="sticky top-0 hidden h-dvh flex-col bg-charcoal text-canvas lg:flex">
      <Link href="/admin" aria-label="Mak Artistry admin" className="press mx-3 mt-4 mb-3 block w-fit px-2.5 text-white">
        <Logo className="h-6!" />
      </Link>
      <SidebarBody {...props} instance="sidebar" />
    </aside>
  );
}

export function AdminMobileNav(props: SidebarProps) {
  const [open, setOpen] = useState(false);
  const reduceMotion = useReducedMotion();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const trigger = triggerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      trigger?.focus();
    };
  }, [open]);

  // Project where the flick would come to rest, then decide from that point.
  function onDragEnd(_: PointerEvent | MouseEvent | TouchEvent, { offset, velocity }: PanInfo) {
    const projection = ((velocity.x / 1000) * DECELERATION) / (1 - DECELERATION);
    if (offset.x + projection < -DRAWER_WIDTH / 2) setOpen(false);
  }

  const hidden = reduceMotion ? { opacity: 0 } : { x: -DRAWER_WIDTH };
  const shown = reduceMotion ? { opacity: 1 } : { x: 0 };

  return (
    <>
      <div className="admin-glass sticky top-0 z-30 flex h-13 items-center gap-2 border-b border-line/70 px-3 lg:hidden">
        <button ref={triggerRef} onClick={() => setOpen(true)} aria-label="Open navigation" aria-expanded={open} className="flex size-9 items-center justify-center rounded-lg text-ink transition-colors hover:bg-black/5">
          <Menu className="size-5" strokeWidth={1.75} aria-hidden="true" />
        </button>
        <Link href="/admin" aria-label="Mak Artistry admin" className="press"><Logo className="h-5!" /></Link>
      </div>
      <AnimatePresence>
        {open && (
          <div className="lg:hidden">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={settle} onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-charcoal/40" aria-hidden="true" />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Admin navigation"
              initial={hidden}
              animate={shown}
              exit={hidden}
              transition={settle}
              drag={reduceMotion ? false : "x"}
              dragConstraints={{ left: -DRAWER_WIDTH, right: 0 }}
              dragElastic={{ left: 0, right: 0.04 }}
              dragMomentum={false}
              onDragEnd={onDragEnd}
              style={{ width: DRAWER_WIDTH, touchAction: "pan-y" }}
              className="fixed inset-y-0 left-0 z-50 flex flex-col bg-charcoal text-canvas shadow-2xl"
            >
              <div className="flex items-center justify-between px-3 pb-2 pt-3">
                <span className="px-2.5 text-white"><Logo className="h-6!" /></span>
                <button ref={closeRef} onClick={() => setOpen(false)} aria-label="Close navigation" className="flex size-9 items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white">
                  <X className="size-5" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
              <SidebarBody {...props} instance="drawer" onNavigate={() => setOpen(false)} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
