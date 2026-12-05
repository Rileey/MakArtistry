"use client";

import { ChevronDown, Copy, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

const menuItemClass = "flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-ink transition-colors duration-150 hover:bg-canvas-soft";

/**
 * The ⋯ menu on a variant card: Edit renames it in place, Duplicate copies it, Delete removes it.
 * Delete is left out when a card cannot be removed, such as a product's only variant.
 */
export function CardMenu({ label, onRename, onDuplicate, onDelete }: { label: string; onRename?: () => void; onDuplicate?: () => void; onDelete?: () => void }) {
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const run = (action?: () => void) => () => {
    setOpen(false);
    action?.();
  };

  return (
    <div ref={wrapper} className="relative" onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); setOpen(false); } }}>
      <button
        type="button"
        aria-label={`${label} actions`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex size-8 items-center justify-center rounded-lg text-ink-soft transition-colors duration-150 hover:bg-canvas-soft hover:text-ink active:scale-95"
      >
        <MoreHorizontal className="size-4" aria-hidden="true" />
      </button>
      {open && (
        <div id={id} role="menu" className="absolute right-0 top-full z-30 mt-1 w-40 overflow-hidden rounded-lg border border-line bg-white py-1 shadow-lg">
          {onRename && (
            <button type="button" role="menuitem" onClick={run(onRename)} className={menuItemClass}>
              <Pencil className="size-3.5" aria-hidden="true" /> Edit name
            </button>
          )}
          {onDuplicate && (
            <button type="button" role="menuitem" onClick={run(onDuplicate)} className={menuItemClass}>
              <Copy className="size-3.5" aria-hidden="true" /> Duplicate
            </button>
          )}
          {onDelete && (
            <button type="button" role="menuitem" onClick={run(onDelete)} className={`${menuItemClass} text-red-700 hover:bg-red-50`}>
              <Trash2 className="size-3.5" aria-hidden="true" /> Delete
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * A collapsible card with its name in the header and a ⋯ menu beside it. Variant cards are drawn
 * this way, so a long product page collapses down to a list of titles.
 */
export function CollapsibleCard({
  name,
  onRename,
  renaming,
  onRenamingChange,
  summary,
  tone = "option",
  menu,
  children,
}: {
  name: string;
  onRename: (name: string) => void;
  renaming: boolean;
  onRenamingChange: (renaming: boolean) => void;
  summary?: string;
  tone?: "variant" | "option";
  menu: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(true);
  const bodyId = useId();
  const isVariant = tone === "variant";

  return (
    <section className={isVariant ? "rounded-xl border border-mauve/30 bg-white shadow-sm" : "rounded-xl border border-line bg-white"}>
      <div className={`flex items-center gap-2 px-4 py-3 ${open ? `border-b ${isVariant ? "border-mauve/20" : "border-line"}` : ""}`}>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpen((value) => !value)}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-lg py-1 text-left transition-colors duration-150 hover:text-mauve-deep"
        >
          <span className={`truncate ${isVariant ? "text-[15px] font-semibold text-ink" : "text-sm font-semibold text-ink"}`}>{name}</span>
          <ChevronDown className={`size-4 shrink-0 text-ink-soft transition-transform duration-200 ${open ? "rotate-180" : ""}`} aria-hidden="true" />
          {summary && <span className="truncate text-xs font-normal text-ink-soft">{summary}</span>}
        </button>
        {menu}
      </div>
      {renaming && (
        <div className={`px-4 py-3 ${open ? "" : "border-t border-line"}`}>
          <label className="block text-[13px] font-medium text-ink">
            Name
            <input
              autoFocus
              value={name}
              onChange={(event) => onRename(event.target.value)}
              onBlur={() => onRenamingChange(false)}
              onKeyDown={(event) => { if (event.key === "Enter" || event.key === "Escape") { event.preventDefault(); onRenamingChange(false); } }}
              className="mt-1.5 w-full rounded-lg border border-line-strong bg-white px-3 py-2 text-sm outline-none transition-[border-color,box-shadow] duration-150 focus:border-mauve focus:ring-3 focus:ring-mauve/15"
            />
          </label>
        </div>
      )}
      <div id={bodyId} hidden={!open} className="p-4 sm:p-5">
        {children}
      </div>
    </section>
  );
}
