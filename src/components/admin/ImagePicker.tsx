import { Check, ImageOff } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const FIRST_ROW = 6;

export type PickerMedia = { id: string; altText: string; secureUrl: string };

// Native radios or checkboxes, so the choice submits with the surrounding form.
export function ImagePicker({
  name,
  media,
  selected = [],
  multiple = false,
  required = false,
  disabled = false,
  eager = false,
  label,
}: {
  name: string;
  media: PickerMedia[];
  selected?: string[];
  multiple?: boolean;
  required?: boolean;
  disabled?: boolean;
  // For a picker near the top of a page, where its first images can be the largest on screen.
  eager?: boolean;
  label: string;
}) {
  if (media.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-dashed border-line-strong px-4 py-5 text-sm text-ink-soft">
        <ImageOff className="size-4 shrink-0" aria-hidden="true" />
        <span>Nothing uploaded here yet. <Link href="/admin/media" className="text-mauve-deep underline underline-offset-2">Open the media library</Link></span>
      </div>
    );
  }
  return (
    <fieldset className="max-h-72 overflow-y-auto p-0.5" disabled={disabled}>
      <legend className="sr-only">{label}</legend>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {!multiple && !required && (
        <label className="flex aspect-square cursor-pointer items-center justify-center rounded-lg bg-canvas-soft text-xs text-ink-soft ring-1 ring-line transition-shadow has-checked:ring-2 has-checked:ring-mauve has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-mauve">
          <input type="radio" name={name} value="" defaultChecked={selected.length === 0} className="size-px opacity-0" />
          None
        </label>
      )}
      {media.map((asset, index) => (
        <label key={asset.id} title={asset.altText} className="group relative aspect-square cursor-pointer overflow-hidden rounded-lg bg-canvas-soft ring-1 ring-line transition-shadow has-checked:ring-2 has-checked:ring-mauve has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-mauve has-disabled:cursor-default">
          <input
            type={multiple ? "checkbox" : "radio"}
            name={name}
            value={asset.id}
            defaultChecked={selected.includes(asset.id)}
            required={required && !multiple}
            className="peer absolute left-2 top-2 size-px opacity-0"
          />
          <Image src={asset.secureUrl} alt={asset.altText} fill sizes="120px" loading={eager && index < FIRST_ROW ? "eager" : undefined} className="object-cover" />
          <span className="absolute right-1.5 top-1.5 hidden size-5 items-center justify-center rounded-full bg-mauve text-white shadow-sm peer-checked:flex">
            <Check className="size-3" strokeWidth={3} aria-hidden="true" />
          </span>
        </label>
      ))}
      </div>
    </fieldset>
  );
}
