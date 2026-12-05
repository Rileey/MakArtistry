"use client";

import { useId, useRef, useState } from "react";
import Image from "next/image";
import { CUSTOMER_UPLOAD_MAX_BYTES, CUSTOMER_UPLOAD_MAX_FILES, stripUploadTokens } from "@/lib/customer-uploads";
import { referenceLinkProblem, type ReferenceChoice } from "@/lib/reference";
import { uploadCustomerFile } from "@/lib/upload-customer-file";
import { HexColorInput, HexColorPicker } from "react-colorful";
import { Check, Link2, Minus, Pipette, Plus, Paperclip, UploadCloud, X } from "lucide-react";
import { COLOUR_WHEEL, STARTING_COLOURS, sampleScreenColour, useEyeDropper } from "@/lib/colour-picking";
import type { CartCustomization, ProductField } from "@/lib/types";

type Value = CartCustomization[string];

interface FieldProps {
  field: ProductField;
  value: Value;
  onChange: (value: Value) => void;
  error?: string;
}

export function SelectField({ field, value, onChange, error }: FieldProps) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium" htmlFor={field.id}>
        {field.label}
      </label>
      <select
        id={field.id}
        value={(value as string) ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-line bg-surface px-3 py-2.5 text-sm focus:border-mauve focus:outline-none"
      >
        <option value="" disabled>
          Select Option
        </option>
        {field.options?.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-xs text-red-600" role="alert">{error}</p>}
    </div>
  );
}

export function SegmentedField({ field, value, onChange, error }: FieldProps) {
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">{field.label}</p>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={field.label}>
        {field.options?.map((o) => {
          const selected = value === o.value;
          return (
            <button
              key={o.value}
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(o.value)}
              className={`border px-4 py-2 text-xs font-medium transition-colors duration-200 ${
                selected
                  ? "border-mauve bg-mauve-pale text-mauve-deep"
                  : "border-line bg-surface text-ink-soft hover:border-line-strong"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
      {error && <p className="mt-1 text-xs text-red-600" role="alert">{error}</p>}
    </div>
  );
}

/**
 * Any colour at all, rather than a fixed set of swatches. The chosen colour is kept as a lowercase
 * hex code, which is the same shape the rest of the shop stores colours in, so it already shows as
 * a swatch on the order in the admin.
 *
 * The picker opens only when asked. Until then the field is one button, because a wheel sitting
 * open in the middle of a form shouts louder than the choices around it.
 */
export function ColourWheelField({ field, value, onChange, error }: FieldProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [before, setBefore] = useState<string | undefined>(undefined);
  const trigger = useRef<HTMLButtonElement>(null);
  const picker = useRef<HTMLDivElement>(null);
  const canSample = useEyeDropper();
  const chosen = typeof value === "string" && value !== "" ? value : undefined;

  const pick = (colour: string) => onChange(colour.toLowerCase());

  function close() {
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  }

  function start() {
    setBefore(chosen);
    if (!chosen) pick(STARTING_COLOURS[0]);
    setOpen(true);
    // The saturation square takes the focus, so the keyboard can drive the picker straight away.
    requestAnimationFrame(() => picker.current?.querySelector<HTMLElement>("[role=slider]")?.focus());
  }

  function cancel() {
    onChange(before ?? "");
    close();
  }

  return (
    <div role="group" aria-labelledby={`${id}-label`}>
      <p id={`${id}-label`} className="mb-1.5 text-sm font-medium">
        {field.label}
        {chosen && <span className="font-normal uppercase text-ink-soft"> · {chosen}</span>}
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <button
          ref={trigger}
          type="button"
          onClick={() => (open ? close() : start())}
          aria-expanded={open}
          className="inline-flex items-center gap-2 rounded-full border border-line-strong py-1 pl-1 pr-3 text-xs text-ink-soft transition-[color,border-color,transform] duration-100 hover:border-mauve hover:text-mauve active:scale-[0.97]"
        >
          <span
            aria-hidden="true"
            className="size-6 rounded-full border border-line"
            style={chosen ? { backgroundColor: chosen } : { background: COLOUR_WHEEL }}
          />
          {chosen ? "Change colour" : "Pick any colour"}
        </button>
        {chosen && (
          <button
            type="button"
            onClick={() => { onChange(""); close(); }}
            className="text-xs text-ink-muted underline underline-offset-2 transition-colors hover:text-mauve"
          >
            Clear
          </button>
        )}
      </div>

      {open && (
        <div
          ref={picker}
          role="group"
          aria-label={`Pick a colour for ${field.label}`}
          onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); cancel(); } }}
          className="mt-3 w-full max-w-72 border border-line bg-surface p-3 shadow-sm"
        >
          <HexColorPicker color={chosen ?? STARTING_COLOURS[0]} onChange={pick} style={{ width: "100%", height: 170 }} />
          <div className="mt-3 flex items-center gap-2">
            <label htmlFor={`${id}-hex`} className="text-xs text-ink-soft">Hex</label>
            <HexColorInput
              id={`${id}-hex`}
              color={chosen ?? STARTING_COLOURS[0]}
              onChange={pick}
              prefixed
              onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); close(); } }}
              className="w-full min-w-0 border border-line bg-surface px-2 py-1.5 font-mono text-sm uppercase focus:border-mauve focus:outline-none"
            />
            {canSample && (
              <button
                type="button"
                aria-label="Pick a colour from the screen"
                onClick={async () => { const sampled = await sampleScreenColour(); if (sampled) pick(sampled); }}
                className="shrink-0 rounded-full p-1.5 text-ink-soft transition-colors hover:text-mauve"
              >
                <Pipette className="size-4" strokeWidth={1.75} />
              </button>
            )}
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <button type="button" onClick={cancel} className="px-3 py-1.5 text-xs font-medium text-ink-soft transition-colors hover:text-ink">Cancel</button>
            <button type="button" onClick={close} className="bg-mauve px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-mauve-hover">Done</button>
          </div>
        </div>
      )}
      {error && <p className="mt-1 text-xs text-red-600" role="alert">{error}</p>}
    </div>
  );
}

export function SwatchesField({ field, value, onChange, error }: FieldProps) {
  const chosen = field.options?.find((o) => o.value === value);
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">
        {field.label}
        {chosen && <span className="font-normal text-ink-soft">: {chosen.label}</span>}
      </p>
      <div className="flex flex-wrap gap-3" role="radiogroup" aria-label={field.label}>
        {field.options?.map((o) => {
          const selected = value === o.value;
          return (
            <button
              key={o.value}
              role="radio"
              aria-checked={selected}
              aria-label={o.label}
              title={o.label}
              onClick={() => onChange(o.value)}
              className={`h-8 w-8 rounded-full border transition-all duration-150 ${
                selected
                  ? "border-mauve ring-2 ring-mauve ring-offset-2 ring-offset-canvas"
                  : "border-line-strong hover:scale-105"
              }`}
              style={{ backgroundColor: o.color }}
            />
          );
        })}
      </div>
      {error && <p className="mt-1 text-xs text-red-600" role="alert">{error}</p>}
    </div>
  );
}

export function QuantityField({ field, value, onChange, error }: FieldProps) {
  const q = Number(value) || field.min || 1;
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">{field.label}</p>
      <div className="inline-flex h-10 items-center border border-line">
        <button
          aria-label="Decrease quantity"
          disabled={q <= (field.min ?? 1)}
          onClick={() => onChange(q - 1)}
          className="px-3 py-2 disabled:opacity-40"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="w-10 text-center text-sm" aria-live="polite">{q}</span>
        <button
          aria-label="Increase quantity"
          disabled={field.max !== undefined && q >= field.max}
          onClick={() => onChange(q + 1)}
          className="px-3 py-2 disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
      {error && <p className="mt-1 text-xs text-red-600" role="alert">{error}</p>}
    </div>
  );
}

export function ToggleField({ field, value, onChange, note }: FieldProps & { note?: string }) {
  const on = Boolean(value);
  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-sm font-medium">{field.label}</span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label={field.label}
          onClick={() => onChange(!on)}
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mauve ${
            on ? "bg-mauve" : "bg-line-strong"
          }`}
        >
          <span
            aria-hidden="true"
            className={`absolute left-0 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 motion-reduce:transition-none ${
              on ? "translate-x-[22px]" : "translate-x-0.5"
            }`}
          />
        </button>
      </div>
      {on && note && <p className="mt-1.5 text-xs text-ink-soft">{note}</p>}
    </div>
  );
}

export function TextField({ field, value, onChange, error, inputType = "text", autoComplete }: FieldProps & { inputType?: string; autoComplete?: string }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium" htmlFor={field.id}>
        {field.label}
      </label>
      <input
        id={field.id}
        type={inputType}
        autoComplete={autoComplete}
        value={(value as string) ?? ""}
        placeholder={field.placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-line bg-surface px-3 py-2.5 text-sm placeholder:text-ink-muted focus:border-mauve focus:outline-none"
      />
      {error && <p className="mt-1 text-xs text-red-600" role="alert">{error}</p>}
    </div>
  );
}

export function TextareaField({ field, value, onChange, error }: FieldProps) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium" htmlFor={field.id}>
        {field.label}
      </label>
      <textarea
        id={field.id}
        rows={4}
        value={(value as string) ?? ""}
        placeholder={field.placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full resize-none border border-line bg-surface px-3 py-2.5 text-sm placeholder:text-ink-muted focus:border-mauve focus:outline-none"
      />
      {error && <p className="mt-1 text-xs text-red-600" role="alert">{error}</p>}
    </div>
  );
}

export function UploadField({ field, value, onChange, onLinkInstead }: FieldProps & { onLinkInstead?: () => void }) {
  const files = (value as string[]) ?? [];
  const [uploading, setUploading] = useState(0);
  const [problem, setProblem] = useState<{ text: string; tooLarge: boolean } | null>(null);

  async function handleFiles(list: FileList | null) {
    if (!list) return;
    setProblem(null);
    const chosen = Array.from(list).slice(0, Math.max(CUSTOMER_UPLOAD_MAX_FILES - files.length, 0));
    const tooLarge = chosen.filter(({ size }) => size > CUSTOMER_UPLOAD_MAX_BYTES);
    if (tooLarge.length) {
      const names = tooLarge.map(({ name }) => name).join(", ");
      setProblem({ text: `${names} ${tooLarge.length > 1 ? "are" : "is"} over 10 MB.${onLinkInstead ? " Paste a link instead." : ""}`, tooLarge: true });
    }
    const uploadable = chosen.filter(({ size }) => size <= CUSTOMER_UPLOAD_MAX_BYTES);
    setUploading(uploadable.length);
    const saved: string[] = [];
    for (const file of uploadable) {
      try {
        saved.push(await uploadCustomerFile(file));
      } catch (error) {
        setProblem({ text: error instanceof Error ? error.message : "That file could not be uploaded. Please try again.", tooLarge: false });
      }
      setUploading((count) => count - 1);
    }
    if (saved.length) onChange([...files, ...saved]);
  }

  return (
    <div>
      {field.label && <p className="mb-1.5 text-sm font-medium">{field.label}</p>}
      <label
        className="flex cursor-pointer flex-col items-center gap-2 border border-dashed border-line-strong bg-surface px-4 py-6 text-center transition-colors hover:border-mauve"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void handleFiles(e.dataTransfer.files);
        }}
      >
        <UploadCloud className="h-6 w-6 text-ink-muted" strokeWidth={1.5} />
        <span className="text-xs text-ink-soft">
          Drag &amp; Drop your picture(s) or <span className="font-medium text-mauve underline">Browse</span>
        </span>
        <span className="text-[11px] text-ink-muted">{uploading > 0 ? "Uploading…" : "Up to 5 files, 10 MB each"}</span>
        <input
          id={field.id}
          type="file"
          accept="image/*,.pdf"
          multiple
          disabled={uploading > 0}
          className="sr-only"
          onChange={(e) => {
            void handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      {problem && (
        <p role="alert" className="mt-1.5 text-xs text-red-700">
          {problem.text}
          {problem.tooLarge && onLinkInstead && (
            <button type="button" onClick={onLinkInstead} className="ml-1.5 font-medium text-mauve-deep underline underline-offset-2">Paste a link</button>
          )}
        </p>
      )}
      {files.length > 0 && (
        <ul className="mt-2 space-y-1">
          {files.map((file) => (
            <li key={file} className="flex items-center justify-between gap-2 bg-canvas-soft px-3 py-1.5 text-xs">
              <span className="truncate">{stripUploadTokens(file)}</span>
              <button
                type="button"
                aria-label={`Remove ${stripUploadTokens(file)}`}
                onClick={() => onChange(files.filter((f) => f !== file))}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const referenceModes = [
  { mode: "file", label: "Upload files", Icon: Paperclip },
  { mode: "link", label: "Paste a link", Icon: Link2 },
] as const;

// Reference images as uploads or, for anything too large, one link. Only the chosen one is sent.
export function ReferenceField({ id, label, hideLabel = false, value, onChange }: {
  id: string;
  label: string;
  hideLabel?: boolean;
  value: ReferenceChoice;
  onChange: (next: ReferenceChoice) => void;
}) {
  const [linkChecked, setLinkChecked] = useState(false);
  const linkProblem = value.mode === "link" && linkChecked ? referenceLinkProblem(value.link) : null;
  const choose = (mode: ReferenceChoice["mode"]) => onChange({ ...value, mode });

  return (
    <fieldset>
      <legend className={hideLabel ? "sr-only" : "mb-2 text-sm font-medium"}>{label}</legend>
      <div className="flex flex-wrap gap-2">
        {referenceModes.map(({ mode, label: modeLabel, Icon }) => {
          const active = value.mode === mode;
          return (
            <label
              key={mode}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-[color,background-color,border-color,transform] duration-100 active:scale-[0.97] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-mauve ${
                active ? "border-mauve bg-mauve-pale/40 text-mauve-deep" : "border-line-strong text-ink-soft hover:border-mauve hover:text-mauve"
              }`}
            >
              <input type="radio" name={`${id}-mode`} value={mode} checked={active} onChange={() => choose(mode)} className="sr-only" />
              <Icon className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
              {modeLabel}
            </label>
          );
        })}
      </div>

      <div className="mt-3">
        {value.mode === "file" ? (
          <UploadField field={{ id: `${id}-files`, type: "upload", label: "" }} value={value.files} onChange={(files) => onChange({ ...value, files: files as string[] })} onLinkInstead={() => choose("link")} />
        ) : (
          <div>
            <label htmlFor={`${id}-link`} className="sr-only">Link to your reference images</label>
            <input
              id={`${id}-link`}
              type="url"
              inputMode="url"
              autoComplete="url"
              placeholder="https://drive.google.com/…"
              value={value.link}
              onChange={(event) => onChange({ ...value, link: event.target.value })}
              onBlur={() => setLinkChecked(true)}
              aria-invalid={linkProblem ? true : undefined}
              aria-describedby={`${id}-link-hint${linkProblem ? ` ${id}-link-problem` : ""}`}
              className="block w-full border border-line bg-surface px-3 py-2.5 text-sm placeholder:text-ink-muted focus:border-mauve focus:outline-none"
            />
            <p id={`${id}-link-hint`} className="mt-1.5 text-[11px] text-ink-muted">A Google Drive, Dropbox or WeTransfer link works. Make sure anyone with the link can view it.</p>
            {linkProblem && <p id={`${id}-link-problem`} role="alert" className="mt-1 text-xs text-red-700">{linkProblem}</p>}
          </div>
        )}
      </div>
    </fieldset>
  );
}

export function MultiSelectImagesField({ field, value, onChange, error, eagerImage }: FieldProps & { eagerImage?: string }) {
  const selected = (value as string[]) ?? [];
  const min = field.minSelections ?? 0;
  const left = Math.max(0, min - selected.length);

  function toggle(v: string) {
    onChange(
      selected.includes(v) ? selected.filter((s) => s !== v) : [...selected, v]
    );
  }

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">
        {field.label}
        {min > 0 && (
          <span className={`ml-2 text-xs font-normal ${left > 0 ? "text-mauve" : "text-success"}`} aria-live="polite">
            {left > 0 ? `(${left} game${left === 1 ? "" : "s"} left)` : "✓ minimum met"}
          </span>
        )}
      </p>
      <div className="grid grid-cols-3 gap-3">
        {field.options?.map((o) => {
          const isSel = selected.includes(o.value);
          return (
            <button
              key={o.value}
              aria-pressed={isSel}
              onClick={() => toggle(o.value)}
              className={`group relative overflow-hidden border text-left transition-colors duration-150 ${
                isSel ? "border-mauve" : "border-line hover:border-line-strong"
              }`}
            >
              <div className="relative aspect-square bg-canvas-soft">
                {o.image && (
                  <Image src={o.image} alt="" fill sizes="120px" loading={o.image === eagerImage ? "eager" : undefined} className="object-cover" />
                )}
                {isSel && (
                  <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-mauve text-white">
                    <Check className="h-3 w-3" strokeWidth={2.5} />
                  </span>
                )}
              </div>
              <span className="block truncate px-2 py-1.5 text-[11px] font-medium">
                {o.label}
              </span>
            </button>
          );
        })}
      </div>
      {error && <p className="mt-1 text-xs text-red-600" role="alert">{error}</p>}
    </div>
  );
}
