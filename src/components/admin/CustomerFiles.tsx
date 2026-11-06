import { FileText } from "lucide-react";
import { Panel } from "@/components/admin/AdminUI";
import { formatBytes } from "@/lib/admin/format";
import type { CustomerFile } from "@/lib/repositories/customer-uploads";

export function CustomerFiles({ files }: { files: CustomerFile[] }) {
  if (files.length === 0) return null;
  return (
    <Panel title="Customer files" description="Private links that expire after an hour. Reload the page for fresh ones.">
      <ul className="grid gap-3 sm:grid-cols-2">
        {files.map((file) => (
          <li key={file.id} className="flex items-center gap-3 rounded-lg border border-line p-2 text-sm">
            <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-canvas-soft">
              {/* eslint-disable-next-line @next/next/no-img-element -- signed private links cannot go through the image optimizer. */}
              {file.url && file.mimeType.startsWith("image/") ? <img src={file.url} alt="" className="size-full object-cover" /> : <FileText className="size-5 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />}
            </div>
            <div className="min-w-0">
              <p className="truncate font-medium">{file.fileName}</p>
              <p className="text-[13px] text-ink-soft">
                {formatBytes(file.byteSize)}
                {" · "}
                {file.url ? <a href={file.url} target="_blank" rel="noopener noreferrer" className="text-mauve-deep hover:underline">Open</a> : "Link unavailable"}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
