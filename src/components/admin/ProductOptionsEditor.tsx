"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useState } from "react";
import { HexColorInput, HexColorPicker } from "react-colorful";
import { Check, Copy, ImagePlus, Plus, Trash2, X } from "lucide-react";
import { adminHintClass, adminInputClass, adminLabelClass, adminSecondaryButtonClass } from "@/components/admin/AdminUI";
import type { PickerMedia } from "@/components/admin/ImagePicker";
import { CUSTOM_FIELD_TYPES, type ColourRow, type Customise, type CustomRow, type SizeRow, newCustomRow } from "@/lib/product-options";

// Rows typed into the editor keep a key of their own, so a row keeps its place while its name changes.
export type Keyed<T> = T & { key: string };
export const keyed = <T,>(rows: T[]): Keyed<T>[] => rows.map((row) => ({ ...row, key: crypto.randomUUID() }));

const removeButtonClass = "inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-soft transition-colors duration-150 hover:bg-red-50 hover:text-red-700 active:scale-95";
const linkButtonClass = "inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs font-medium text-ink-soft transition-colors duration-150 hover:bg-canvas-soft hover:text-ink active:scale-[0.97]";

// Naira in the box, kobo in the data.
function NairaInput({ label, value, onChange, placeholder = "0" }: { label: string; value?: number; onChange: (kobo: number | undefined) => void; placeholder?: string }) {
  return (
    <div className="relative">
      <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-soft">₦</span>
      <input
        aria-label={label}
        type="number"
        min="0"
        step="1"
        inputMode="numeric"
        value={value ? value / 100 : ""}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value === "" ? undefined : Math.max(0, Math.round(Number(event.target.value) * 100)))}
        className={`${adminInputClass} pl-7`}
      />
    </div>
  );
}

export function AdminSwitch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mauve ${checked ? "bg-mauve" : "bg-line-strong"}`}
    >
      <span aria-hidden="true" className={`absolute left-0 top-0.5 size-5 rounded-full bg-white shadow transition-transform duration-200 motion-reduce:transition-none ${checked ? "translate-x-[22px]" : "translate-x-0.5"}`} />
    </button>
  );
}

export function SizesEditor({ rows, onChange }: { rows: Keyed<SizeRow>[]; onChange: (rows: Keyed<SizeRow>[]) => void }) {
  const update = (key: string, patch: Partial<SizeRow>) => onChange(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  return (
    <fieldset>
      <legend className={adminLabelClass}>Available sizes <span className="font-normal text-ink-soft">(optional)</span></legend>
      <span className={adminHintClass}>Add to the base price for bigger sizes. The shop works out the total for the buyer.</span>
      {rows.length > 0 && (
        <div className="mt-3 space-y-2">
          <div className="grid grid-cols-[1fr_9rem_2.25rem] gap-2 text-xs text-ink-soft" aria-hidden="true">
            <span>Size</span>
            <span>Price addition</span>
          </div>
          {rows.map((row, index) => (
            <div key={row.key} className="grid grid-cols-[1fr_9rem_2.25rem] items-center gap-2">
              <input aria-label={`Size ${index + 1}`} value={row.label} placeholder="Medium (25 × 25 cm)" onChange={(event) => update(row.key, { label: event.target.value })} className={adminInputClass} />
              <NairaInput label={`Price addition for size ${index + 1}`} value={row.priceDelta} onChange={(priceDelta) => update(row.key, { priceDelta })} />
              <button type="button" aria-label={`Remove size ${index + 1}`} onClick={() => onChange(rows.filter(({ key }) => key !== row.key))} className={removeButtonClass}>
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
      <button type="button" onClick={() => onChange([...rows, ...keyed([{ label: "" }])])} className={`mt-3 ${adminSecondaryButtonClass}`}>
        <Plus className="size-4" aria-hidden="true" /> Add size
      </button>
    </fieldset>
  );
}

function ColourSwatchPicker({ label, colour, onChange }: { label: string; colour: string; onChange: (colour: string) => void }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="relative">
      <button
        type="button"
        aria-label={`${label}: ${colour.toUpperCase()}. Change colour`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
        className={`flex h-[38px] items-center gap-2 rounded-lg border border-line-strong bg-white pl-1.5 pr-3 text-sm transition-colors duration-150 hover:bg-canvas-soft active:scale-[0.98]`}
      >
        <span className="size-7 rounded-md ring-1 ring-black/10" style={{ backgroundColor: colour }} />
        <span className="font-mono text-xs uppercase">{colour}</span>
      </button>
      {open && (
        <div
          id={id}
          onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); setOpen(false); } }}
          className="absolute left-0 top-full z-20 mt-2 w-64 rounded-xl border border-line bg-white p-3 shadow-lg"
        >
          <HexColorPicker color={colour} onChange={onChange} style={{ width: "100%", height: 160 }} />
          <div className="mt-3 flex items-center gap-2">
            <label htmlFor={`${id}-hex`} className="text-xs text-ink-soft">Hex</label>
            <HexColorInput
              id={`${id}-hex`}
              color={colour}
              onChange={onChange}
              prefixed
              onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); setOpen(false); } }}
              className={`${adminInputClass} font-mono uppercase`}
            />
            <button type="button" onClick={() => setOpen(false)} className="shrink-0 rounded-lg bg-mauve px-2.5 py-2 text-xs font-medium text-white hover:bg-mauve-hover">Done</button>
          </div>
        </div>
      )}
    </div>
  );
}

function ColourPhotos({ name, chosen, media, onChange }: { name: string; chosen: string[]; media: PickerMedia[]; onChange: (gallery: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const altFor = (url: string) => media.find(({ secureUrl }) => secureUrl === url)?.altText ?? "";
  const toggle = (url: string) => onChange(chosen.includes(url) ? chosen.filter((item) => item !== url) : [...chosen, url].slice(0, 8));
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {chosen.map((url, index) => (
          <span key={url} className="group relative size-14 overflow-hidden rounded-lg bg-canvas-soft ring-1 ring-line">
            <Image src={url} alt={altFor(url) || `${name} photo ${index + 1}`} fill sizes="56px" className="object-cover" />
            <button type="button" aria-label={`Remove ${name} photo ${index + 1}`} onClick={() => toggle(url)} className="absolute right-0.5 top-0.5 flex size-5 items-center justify-center rounded-full bg-white/90 text-ink shadow-sm hover:bg-white">
              <X className="size-3" aria-hidden="true" />
            </button>
          </span>
        ))}
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((value) => !value)} className={`size-14 flex-col gap-0.5 !px-0 text-[11px] ${adminSecondaryButtonClass}`}>
          <ImagePlus className="size-4" aria-hidden="true" />
          {open ? "Done" : "Add"}
        </button>
      </div>
      {open && (
        <div id={id} className="mt-3 rounded-lg border border-line p-2">
          {media.length === 0 ? (
            <p className="p-2 text-sm text-ink-soft">Nothing uploaded yet. <Link href="/admin/media" className="text-mauve-deep underline underline-offset-2">Open the media library</Link></p>
          ) : (
            <div role="group" aria-label={`Photos for ${name}`} className="grid max-h-60 grid-cols-4 gap-2 overflow-y-auto p-0.5 sm:grid-cols-6 lg:grid-cols-8">
              {media.map((asset) => {
                const picked = chosen.includes(asset.secureUrl);
                return (
                  <button key={asset.id} type="button" aria-pressed={picked} title={asset.altText} onClick={() => toggle(asset.secureUrl)} className={`relative aspect-square overflow-hidden rounded-lg bg-canvas-soft transition-shadow ${picked ? "ring-2 ring-mauve" : "ring-1 ring-line hover:ring-line-strong"}`}>
                    <Image src={asset.secureUrl} alt={asset.altText} fill sizes="80px" className="object-cover" />
                    {picked && (
                      <span className="absolute right-1 top-1 flex size-5 items-center justify-center rounded-full bg-mauve text-white shadow-sm">
                        <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const STARTING_COLOURS = ["#A5668B", "#222121", "#C9A227", "#F3D9D1", "#FFFFFF", "#5B7F95"];

// Product colours (with their own photos and price) or a buyer's colour choice such as ribbon colour.
export function ColoursEditor({ rows, onChange, media, kind }: { rows: Keyed<ColourRow>[]; onChange: (rows: Keyed<ColourRow>[]) => void; media: PickerMedia[]; kind: "product" | "choice" }) {
  const update = (key: string, patch: Partial<ColourRow>) => onChange(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  const add = () => {
    const color = STARTING_COLOURS.find((hex) => !rows.some(({ color }) => color.toUpperCase() === hex)) ?? "#000000";
    onChange([...rows, ...keyed([{ label: "", color, gallery: [] }])]);
  };
  const name = (row: ColourRow, index: number) => row.label.trim() || `Colour ${index + 1}`;
  return (
    <div>
      <div className="space-y-3">
        {rows.map((row, index) => (
          <div key={row.key} className={kind === "product" ? "rounded-lg border border-line p-3.5" : ""}>
            <div className="flex flex-wrap items-end gap-2">
              <label className={`min-w-40 flex-1 ${adminLabelClass}`}>
                <span className={kind === "choice" && index > 0 ? "sr-only" : undefined}>Colour name</span>
                <input value={row.label} placeholder={kind === "product" ? "Blush pink" : "Gold"} onChange={(event) => update(row.key, { label: event.target.value })} className={`mt-1.5 ${adminInputClass}`} />
              </label>
              <ColourSwatchPicker label={name(row, index)} colour={row.color} onChange={(color) => update(row.key, { color })} />
              {kind === "product" && (
                <div className="w-36">
                  <span className={adminLabelClass} aria-hidden="true">Price addition</span>
                  <div className="mt-1.5"><NairaInput label={`Price addition for ${name(row, index)}`} value={row.priceDelta} onChange={(priceDelta) => update(row.key, { priceDelta })} /></div>
                </div>
              )}
              <div className="flex">
                {kind === "product" && (
                  <button type="button" aria-label={`Duplicate ${name(row, index)}`} title="Duplicate" onClick={() => onChange([...rows.slice(0, index + 1), ...keyed([{ ...row, value: undefined, label: row.label ? `${row.label} copy` : "" }]), ...rows.slice(index + 1)])} className={`${removeButtonClass} hover:!bg-canvas-soft hover:!text-ink`}>
                    <Copy className="size-4" aria-hidden="true" />
                  </button>
                )}
                <button type="button" aria-label={`Remove ${name(row, index)}`} title="Remove" onClick={() => onChange(rows.filter(({ key }) => key !== row.key))} className={removeButtonClass}>
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            {kind === "product" && (
              <div className="mt-3">
                <p className={adminLabelClass}>Photos of this colour <span className="font-normal text-ink-soft">(up to 8)</span></p>
                <span className={`${adminHintClass} mb-2`}>The shop shows these when a buyer picks {row.label.trim() || "this colour"}. Without any, it shows the main images.</span>
                <ColourPhotos name={name(row, index)} chosen={row.gallery} media={media} onChange={(gallery) => update(row.key, { gallery })} />
              </div>
            )}
          </div>
        ))}
      </div>
      <button type="button" onClick={add} className={`${rows.length ? "mt-3" : ""} ${adminSecondaryButtonClass}`}>
        <Plus className="size-4" aria-hidden="true" /> Add colour
      </button>
    </div>
  );
}

export type KeyedCustomise = Omit<Customise, "rows"> & { rows: (CustomRow & { colours: Keyed<ColourRow>[] })[] };
export const keyedCustomise = (customise: Customise): KeyedCustomise => ({ ...customise, rows: customise.rows.map((row) => ({ ...row, colours: keyed(row.options) })) });
export const plainCustomise = (customise: KeyedCustomise): Customise => ({ ...customise, rows: customise.rows.map((row) => ({ ...row, options: row.colours })) });

export function CustomiseEditor({ value, onChange, media }: { value: KeyedCustomise; onChange: (value: KeyedCustomise) => void; media: PickerMedia[] }) {
  const update = (id: string, patch: Partial<KeyedCustomise["rows"][number]>) => onChange({ ...value, rows: value.rows.map((row) => (row.id === id ? { ...row, ...patch } : row)) });
  const typeLabel = (type: string) => CUSTOM_FIELD_TYPES.find((item) => item.type === type)?.label ?? type;
  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-[15px] font-semibold text-ink">Customize?</h2>
          <p className="mt-0.5 text-xs text-ink-soft">{value.on ? "Buyers see a Customize? switch that opens the fields below." : "Off. Buyers can’t personalise this product."}</p>
        </div>
        <AdminSwitch label="Offer customisation" checked={value.on} onChange={(on) => onChange({ ...value, on, rows: on && value.rows.length === 0 ? [{ ...newCustomRow(), colours: [] }] : value.rows })} />
      </div>
      {value.on && (
        <div className="mt-4 space-y-4">
          <div className="max-w-56">
            <span className={adminLabelClass} aria-hidden="true">Extra cost per item</span>
            <div className="mt-1.5"><NairaInput label="Extra cost per item for customising" value={value.fee} onChange={(fee) => onChange({ ...value, fee })} /></div>
            <span className={adminHintClass}>Charged once the buyer fills in a field below.</span>
          </div>
          {value.rows.map((row, index) => (
            <fieldset key={row.id} className="rounded-lg border border-line p-3.5">
              <legend className="sr-only">Customisation field {index + 1}</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className={adminLabelClass}>
                  Field name
                  <input value={row.label} placeholder="Name on the lid" onChange={(event) => update(row.id, { label: event.target.value })} className={`mt-1.5 ${adminInputClass}`} />
                </label>
                <label className={adminLabelClass}>
                  Field type
                  <select value={row.type} onChange={(event) => update(row.id, { type: event.target.value, colours: event.target.value === "swatches" && row.colours.length === 0 ? keyed([{ label: "", color: STARTING_COLOURS[0], gallery: [] }]) : row.colours })} className={`mt-1.5 ${adminInputClass}`}>
                    {CUSTOM_FIELD_TYPES.map(({ type, label }) => <option key={type} value={type}>{label}</option>)}
                    {!CUSTOM_FIELD_TYPES.some(({ type }) => type === row.type) && <option value={row.type}>{typeLabel(row.type)}</option>}
                  </select>
                </label>
                <label className={adminLabelClass}>
                  Field description <span className="font-normal text-ink-soft">(optional)</span>
                  <input value={row.description} placeholder={row.type === "text" || row.type === "textarea" ? "e.g. To Adaeze, with love" : "A short note for the buyer"} onChange={(event) => update(row.id, { description: event.target.value })} className={`mt-1.5 ${adminInputClass}`} />
                </label>
                <div>
                  <span className={adminLabelClass} aria-hidden="true">Extra cost <span className="font-normal text-ink-soft">(optional)</span></span>
                  <div className="mt-1.5"><NairaInput label={`Extra cost for ${row.label || `field ${index + 1}`}`} value={row.fee} onChange={(fee) => update(row.id, { fee })} /></div>
                </div>
              </div>
              {row.type === "swatches" && (
                <div className="mt-3">
                  <p className={`${adminLabelClass} mb-1.5`}>Colours to choose from</p>
                  <ColoursEditor kind="choice" rows={row.colours} media={media} onChange={(colours) => update(row.id, { colours })} />
                </div>
              )}
              <div className="mt-3 flex items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-xs text-ink">
                  <input type="checkbox" checked={row.required} onChange={(event) => update(row.id, { required: event.target.checked })} />
                  Buyers must fill this in when they customise
                </label>
                <button type="button" onClick={() => onChange({ ...value, rows: value.rows.filter(({ id }) => id !== row.id) })} className={`${linkButtonClass} hover:!bg-red-50 hover:!text-red-700`}>
                  <Trash2 className="size-3.5" aria-hidden="true" /> Remove field
                </button>
              </div>
            </fieldset>
          ))}
          <button type="button" onClick={() => onChange({ ...value, rows: [...value.rows, { ...newCustomRow(), colours: [] }] })} className={adminSecondaryButtonClass}>
            <Plus className="size-4" aria-hidden="true" /> Add field
          </button>
        </div>
      )}
    </div>
  );
}
