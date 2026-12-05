"use client";

import { useState } from "react";
import { Link2, Paperclip, UploadCloud, X } from "lucide-react";
import { CUSTOMER_UPLOAD_MAX_BYTES, stripUploadTokens } from "@/lib/customer-uploads";
import { isWebLink } from "@/lib/custom-order";
import { uploadCustomerFile } from "@/lib/upload-customer-file";

export type Reference = { mode: "file" | "link" | null; file?: string; link: string; uploading: boolean };
export const emptyReference: Reference = { mode: null, link: "", uploading: false };

const pill = (active: boolean) =>
  `inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-[color,background-color,border-color,transform] duration-100 active:scale-[0.97] ${
    active ? "border-mauve bg-mauve-pale/40 text-mauve-deep" : "border-line-strong text-ink-soft hover:border-mauve hover:text-mauve"
  }`;

// One reference per product: a file, or a link for anything too large to upload. Choosing one drops the other.
export function ReferenceInput({ id, value, onChange }: { id: string; value: Reference; onChange: (next: Reference) => void }) {
  const [problem, setProblem] = useState<{ text: string; tooLarge: boolean } | null>(null);
  const linkInvalid = value.mode === "link" && value.link.trim() !== "" && !isWebLink(value.link);

  function choose(mode: Reference["mode"]) {
    setProblem(null);
    onChange(mode === value.mode ? emptyReference : { ...emptyReference, mode });
  }

  async function upload(file: File | undefined) {
    if (!file) return;
    if (file.size > CUSTOMER_UPLOAD_MAX_BYTES) {
      setProblem({ text: `${file.name} is over 10 MB. Paste a link to it instead.`, tooLarge: true });
      return;
    }
    setProblem(null);
    onChange({ ...value, mode: "file", uploading: true });
    try {
      onChange({ mode: "file", link: "", uploading: false, file: await uploadCustomerFile(file) });
    } catch (error) {
      onChange({ ...value, mode: "file", uploading: false, file: undefined });
      setProblem({ text: error instanceof Error ? error.message : "That file could not be uploaded. Please try again.", tooLarge: false });
    }
  }

  return (
    <div className="mb-5 py-3">
      <p className="text-sm text-ink-soft">Reference <span className="text-ink-muted">(optional)</span></p>
      <div role="radiogroup" aria-label="Reference" className="mt-2 flex flex-wrap gap-2">
        <button type="button" role="radio" aria-checked={value.mode === "file"} onClick={() => choose("file")} className={pill(value.mode === "file")}>
          <Paperclip className="size-3.5" strokeWidth={1.5} aria-hidden="true" /> Upload a file
        </button>
        <button type="button" role="radio" aria-checked={value.mode === "link"} onClick={() => choose("link")} className={pill(value.mode === "link")}>
          <Link2 className="size-3.5" strokeWidth={1.5} aria-hidden="true" /> Paste a link
        </button>
      </div>

      {value.mode === "file" && (value.file ? (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-sm bg-canvas-soft px-3 py-2 text-xs">
          <span className="truncate">{stripUploadTokens(value.file)}</span>
          <button type="button" aria-label={`Remove ${stripUploadTokens(value.file)}`} onClick={() => onChange({ ...emptyReference, mode: "file" })} className="shrink-0 rounded-full p-1 transition-colors hover:text-mauve">
            <X className="size-3.5" />
          </button>
        </div>
      ) : (
        <label
          className={`mt-3 flex cursor-pointer flex-col items-center gap-1.5 rounded-sm border border-dashed border-line-strong px-4 py-5 text-center transition-colors hover:border-mauve ${value.uploading ? "pointer-events-none opacity-70" : ""}`}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            void upload(event.dataTransfer.files[0]);
          }}
        >
          <UploadCloud className="size-5 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
          <span className="text-xs text-ink-soft">{value.uploading ? "Uploading…" : <>Drop a file here or <span className="font-medium text-mauve underline">browse</span></>}</span>
          <span className="text-[11px] text-ink-muted">JPG, PNG, WebP, GIF, AVIF or PDF, up to 10 MB</span>
          <input id={`${id}-file`} type="file" accept="image/*,.pdf" disabled={value.uploading} className="sr-only" onChange={(event) => { void upload(event.target.files?.[0]); event.target.value = ""; }} />
        </label>
      ))}

      {value.mode === "link" && (
        <div className="mt-3">
          <label htmlFor={`${id}-link`} className="sr-only">Link to your reference</label>
          <input
            id={`${id}-link`}
            type="url"
            inputMode="url"
            autoComplete="url"
            placeholder="https://drive.google.com/…"
            value={value.link}
            onChange={(event) => onChange({ ...value, link: event.target.value })}
            aria-invalid={linkInvalid || undefined}
            aria-describedby={linkInvalid ? `${id}-link-problem` : undefined}
            className="block w-full rounded-sm border-0 border-b border-ink/60 bg-transparent px-0 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-mauve focus:outline-none focus:ring-0"
          />
          {linkInvalid && <p id={`${id}-link-problem`} className="mt-1.5 text-xs text-red-700">Links start with http:// or https://.</p>}
        </div>
      )}

      {problem && (
        <p role="alert" className="mt-2 text-xs text-red-700">
          {problem.text}
          {problem.tooLarge && (
            <button type="button" onClick={() => choose("link")} className="ml-1.5 font-medium text-mauve-deep underline underline-offset-2">Paste a link</button>
          )}
        </p>
      )}
    </div>
  );
}
