"use client";

import { useState } from "react";
import Image from "next/image";
import { CUSTOMER_UPLOAD_MAX_FILES, stripUploadTokens } from "@/lib/customer-uploads";
import { uploadCustomerFile } from "@/lib/upload-customer-file";
import { Check, Minus, Plus, UploadCloud, X } from "lucide-react";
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
            {o.priceDelta ? ` (+₦${o.priceDelta.toLocaleString()})` : ""}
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

export function SwatchesField({ field, value, onChange, error }: FieldProps) {
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">{field.label}</p>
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

export function ToggleField({ field, value, onChange }: FieldProps) {
  const on = Boolean(value);
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm font-medium">{field.label}</span>
      <button
        role="switch"
        aria-checked={on}
        aria-label={field.label}
        onClick={() => onChange(!on)}
        className={`relative h-6 w-11 rounded-full transition-colors duration-200 ${
          on ? "bg-mauve" : "bg-line-strong"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
            on ? "translate-x-[22px]" : "translate-x-0.5"
          }`}
        />
        <span className="sr-only">{on ? "Yes" : "No"}</span>
      </button>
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

export function UploadField({ field, value, onChange }: FieldProps) {
  const files = (value as string[]) ?? [];
  const [uploading, setUploading] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);

  async function handleFiles(list: FileList | null) {
    if (!list) return;
    setProblem(null);
    const chosen = Array.from(list).slice(0, Math.max(CUSTOMER_UPLOAD_MAX_FILES - files.length, 0));
    setUploading(chosen.length);
    const saved: string[] = [];
    for (const file of chosen) {
      try {
        saved.push(await uploadCustomerFile(file));
      } catch (error) {
        setProblem(error instanceof Error ? error.message : "That file could not be uploaded. Please try again.");
      }
      setUploading((count) => count - 1);
    }
    if (saved.length) onChange([...files, ...saved]);
  }

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">{field.label}</p>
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
      {problem && <p role="alert" className="mt-1.5 text-xs text-red-600">{problem}</p>}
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
