"use client";

import { CloudUpload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { adminButtonClass, adminHintClass, adminInputClass, adminLabelClass } from "@/components/admin/AdminUI";
import { formatBytes } from "@/lib/admin/format";
import { uploadMedia } from "@/lib/admin/upload-media";

type Notice = { tone: "success" | "error"; text: string };
export type LibraryChoice = { folder: string; name: string };

export function MediaUploadForm({ libraries, defaultFolder }: { libraries: LibraryChoice[]; defaultFolder?: string }) {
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
    setPending(true);
    setNotice(null);
    try {
      await uploadMedia(file, { folder: String(fields.get("folder")), altText: String(fields.get("altText") ?? "") });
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
        <select name="folder" defaultValue={defaultFolder} className={`mt-1.5 ${adminInputClass}`}>
          {libraries.map(({ folder, name }) => <option key={folder} value={folder}>{name}</option>)}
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
