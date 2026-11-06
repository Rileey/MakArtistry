"use client";

import Link from "next/link";
import { Pencil } from "lucide-react";
import { createContext, useContext } from "react";

export type PublicEditCapability =
  | "siteContent"
  | "productsCreate"
  | "productsUpdate"
  | "blogCreate"
  | "blogUpdate";
export type PublicEditCapabilities = Record<PublicEditCapability, boolean>;

const PublicEditContext = createContext<PublicEditCapabilities>({
  siteContent: false,
  productsCreate: false,
  productsUpdate: false,
  blogCreate: false,
  blogUpdate: false,
});

export function PublicEditProvider({
  capabilities,
  children,
}: {
  capabilities: PublicEditCapabilities;
  children: React.ReactNode;
}) {
  return (
    <PublicEditContext.Provider value={capabilities}>
      {children}
    </PublicEditContext.Provider>
  );
}

export function PublicEditLink({
  capability,
  href,
  label,
  className = "absolute right-3 top-3",
}: {
  capability: PublicEditCapability;
  href: string;
  label: string;
  className?: string;
}) {
  const capabilities = useContext(PublicEditContext);
  if (!capabilities[capability]) return null;

  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      className={`${className} z-40 inline-flex size-9 items-center justify-center rounded-full border border-white/80 bg-mauve text-white shadow-[0_4px_16px_rgba(34,33,33,.28)] transition hover:scale-105 hover:bg-mauve-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mauve`}
    >
      <Pencil className="size-4" strokeWidth={2} aria-hidden="true" />
    </Link>
  );
}
