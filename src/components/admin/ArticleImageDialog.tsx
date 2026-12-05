"use client";

import { Check, CloudUpload } from "lucide-react";
import Image from "next/image";
import { useId, useRef, useState } from "react";
import { adminButtonClass, adminHintClass, adminInputClass, adminLabelClass, adminSecondaryButtonClass } from "@/components/admin/AdminUI";
import { EmptyLibrary, LibraryFilter, useLibraryFilter, type PickerMedia } from "@/components/admin/ImagePicker";
import { ModalShell } from "@/components/shared/ModalShell";
import { formatBytes } from "@/lib/admin/format";
import { uploadMedia } from "@/lib/admin/upload-media";

export type ArticleImages = { media: PickerMedia[]; library: string; uploadFolder: string };

// Picks an image from the media library, or uploads one into the given library, for the place the cursor is in the article.
export function ArticleImageDialog({ images, trigger, onClose, onInsert }: { images: ArticleImages; trigger: HTMLElement | null; onClose: () => void; onInsert: (image: { src: string; alt: string }) => void }) {
  const id = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const [media, setMedia] = useState(images.media);
  const [chosen, setChosen] = useState<PickerMedia | null>(null);
  const [alt, setAlt] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const filter = useLibraryFilter(media, images.library, () => false);

  function choose(asset: PickerMedia) {
    setChosen(asset);
    setAlt(asset.altText);
    setFile(null);
    setProblem(null);
  }

  async function upload() {
    if (!file) return;
    if (!alt.trim()) {
      setProblem("Describe the image first. It is read aloud to people who can’t see it.");
      return;
    }
    setUploading(true);
    setProblem(null);
    try {
      const asset = await uploadMedia(file, { folder: images.uploadFolder, altText: alt.trim() });
      const added = { id: asset.id, secureUrl: asset.url, altText: asset.altText, library: images.library };
      setMedia((current) => [added, ...current]);
      filter.setLibrary(images.library);
      setChosen(added);
      setFile(null);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "Upload failed. Try again.");
    } finally {
      setUploading(false);
    }
  }

  const ready = Boolean(chosen && alt.trim());
  return (
    <ModalShell labelledBy={`${id}-title`} trigger={trigger} onClose={onClose} className="mak-modal flex max-h-[calc(100dvh-2rem)] max-w-[44rem] flex-col rounded-2xl">
      <div className="border-b border-line px-6 pb-4 pt-5">
        <h2 id={`${id}-title`} className="font-display text-lg font-semibold tracking-[-0.01em] text-ink">Add an image</h2>
        <p className="mt-0.5 text-sm text-ink-soft">It goes where the cursor is in the article.</p>
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
        <div>
          <p className={`${adminLabelClass} mb-1.5`}>Choose from the media library</p>
          {media.length === 0 ? <EmptyLibrary /> : (
            <>
              <LibraryFilter libraries={filter.libraries} library={filter.library} onChange={filter.setLibrary} />
              <div role="group" aria-label="Images" className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto p-0.5 sm:grid-cols-5">
                {media.filter(filter.shows).map((asset) => {
                  const picked = chosen?.id === asset.id;
                  return (
                    <button key={asset.id} type="button" aria-pressed={picked} title={asset.altText} onClick={() => choose(asset)} className={`relative aspect-square overflow-hidden rounded-lg bg-canvas-soft transition-shadow ${picked ? "ring-2 ring-mauve" : "ring-1 ring-line hover:ring-line-strong"}`}>
                      <Image src={asset.secureUrl} alt={asset.altText} fill sizes="120px" className="object-cover" />
                      {picked && (
                        <span className="absolute right-1.5 top-1.5 flex size-5 items-center justify-center rounded-full bg-mauve text-white shadow-sm">
                          <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div>
          <p className={`${adminLabelClass} mb-1.5`}>Or upload a new one</p>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => fileInput.current?.click()} className={adminSecondaryButtonClass}>
              <CloudUpload className="size-4" aria-hidden="true" />
              {file ? "Choose another file" : "Choose a file"}
            </button>
            <span className="min-w-0 truncate text-sm text-ink-soft">{file ? `${file.name} · ${formatBytes(file.size)}` : `Images to 10 MB, saved in ${images.library}`}</span>
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
              aria-label="Image file"
              className="sr-only"
              tabIndex={-1}
              onChange={(event) => {
                const next = event.target.files?.[0] ?? null;
                setFile(next);
                if (next) { setChosen(null); setAlt(""); }
                setProblem(null);
              }}
            />
          </div>
        </div>

        <label className={adminLabelClass}>Alt text
          <input
            value={alt}
            onChange={(event) => setAlt(event.target.value)}
            // The dialog sits inside the article form, so Enter must not save the post.
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              if (file) upload();
              else if (chosen && alt.trim()) onInsert({ src: chosen.secureUrl, alt: alt.trim() });
            }}
            maxLength={300} disabled={!chosen && !file} className={`mt-1.5 ${adminInputClass}`} />
          <span className={adminHintClass}>Describe the image for people who can’t see it.</span>
        </label>
        {problem && <p role="alert" className="text-sm text-red-700">{problem}</p>}
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-line px-6 py-4 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} className={`press min-h-11 sm:min-h-0 ${adminSecondaryButtonClass}`}>Cancel</button>
        {file ? (
          <button type="button" onClick={upload} disabled={uploading} aria-busy={uploading || undefined} className={`press min-h-11 sm:min-h-0 ${adminButtonClass}`}>{uploading ? "Uploading…" : "Upload"}</button>
        ) : (
          <button type="button" disabled={!ready} onClick={() => chosen && onInsert({ src: chosen.secureUrl, alt: alt.trim() })} className={`press min-h-11 sm:min-h-0 ${adminButtonClass}`}>Insert image</button>
        )}
      </div>
    </ModalShell>
  );
}
