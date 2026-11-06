"use client";

import { CloudUpload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { adminButtonClass, adminHintClass, adminInputClass, adminLabelClass } from "@/components/admin/AdminUI";
import { formatBytes } from "@/lib/admin/format";

type Notice = { tone: "success" | "error"; text: string };

async function postJson(url: string, body: unknown) {
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "Upload failed. Try again.");
  return data;
}

async function imageSize(file: File) {
  if (!file.type.startsWith("image/")) return {};
  try {
    const bitmap = await createImageBitmap(file);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
  } catch {
    return {};
  }
}

export function MediaUploadForm() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [fileLabel, setFileLabel] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [pending, setPending] = useState(false);

  function describeFile(file?: File) {
    setFileLabel(file ? `${file.name} · ${formatBytes(file.size)}` : null);
    setNotice(null);
  }

  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // React clears currentTarget once this handler awaits, so keep the form.
    const form = event.currentTarget;
    const fields = new FormData(form);
    const file = fields.get("file");
    if (!(file instanceof File) || !file.size) return;
    const details = { mimeType: file.type, folder: fields.get("folder"), altText: fields.get("altText") ?? "" };
    setPending(true);
    setNotice(null);
    try {
      const signed = await postJson("/api/admin/media/sign", { ...details, byteSize: file.size });
      const { path, uploadUrl } = signed as { path: string; uploadUrl: string };
      // The file goes straight to storage, so it never hits the 4.5 MB limit on Vercel functions.
      const stored = await fetch(uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
      if (!stored.ok) throw new Error("The file could not be uploaded. Try again.");
      await postJson("/api/admin/media/complete", { ...details, path, ...(await imageSize(file)) });
      form.reset();
      setFileLabel(null);
      setNotice({ tone: "success", text: "Upload complete." });
      router.refresh();
    } catch (error) {
      setNotice({ tone: "error", text: error instanceof Error ? error.message : "Upload failed. Try again." });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={upload} className="space-y-4">
      <label
        onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (fileInput.current && event.dataTransfer.files.length) {
            fileInput.current.files = event.dataTransfer.files;
            describeFile(event.dataTransfer.files[0]);
          }
        }}
        className={`flex cursor-pointer flex-col items-center rounded-lg border border-dashed px-4 py-6 text-center transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-mauve ${dragging ? "border-mauve bg-mauve-pale/30" : "border-line-strong hover:bg-canvas-soft"}`}
      >
        <CloudUpload className="size-5 text-ink-soft" strokeWidth={1.75} aria-hidden="true" />
        <span className="mt-2 max-w-full truncate text-sm font-medium">{fileLabel ?? "Drop a file, or browse"}</span>
        <span className="mt-0.5 text-xs text-ink-soft">Images to 10 MB, videos to 50 MB</span>
        <input ref={fileInput} name="file" type="file" required onChange={(event) => describeFile(event.target.files?.[0])} accept="image/jpeg,image/png,image/webp,image/avif,image/gif,video/mp4,video/webm" className="sr-only" />
      </label>
      <label className={adminLabelClass}>Library
        <select name="folder" className={`mt-1.5 ${adminInputClass}`}>
          <option value="makartistry/products">Products</option>
          <option value="makartistry/blog">Blog</option>
          <option value="makartistry/site-content">Site content</option>
        </select>
      </label>
      <label className={adminLabelClass}>Alt text
        <input name="altText" maxLength={300} className={`mt-1.5 ${adminInputClass}`} />
        <span className={adminHintClass}>Describe the image for screen readers. Required for images.</span>
      </label>
      {notice && <p role={notice.tone === "error" ? "alert" : "status"} className={`text-sm ${notice.tone === "error" ? "text-red-700" : "text-emerald-700"}`}>{notice.text}</p>}
      <button disabled={pending} aria-busy={pending || undefined} className={`w-full ${adminButtonClass}`}>{pending ? "Uploading…" : "Upload"}</button>
    </form>
  );
}
