"use client";

import { TriangleAlert } from "lucide-react";
import { adminButtonClass, adminSecondaryButtonClass } from "@/components/admin/AdminUI";

export default function AdminError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <div role="alert" className="mx-auto mt-16 max-w-md text-center">
      <TriangleAlert className="mx-auto size-6 text-amber-600" strokeWidth={1.75} aria-hidden="true" />
      <h1 className="mt-3 font-display text-xl font-semibold">That didn’t go through</h1>
      <p className="mt-1 text-sm leading-6 text-ink-soft">Nothing further was changed. Try again, and if it keeps happening, share this reference with whoever looks after the site.</p>
      {error.digest && <p className="mt-2 text-xs text-ink-muted">Reference: {error.digest}</p>}
      <div className="mt-5 flex justify-center gap-2">
        <button onClick={() => retry()} className={adminButtonClass}>Try again</button>
        <a href="/admin" className={`press ${adminSecondaryButtonClass}`}>Back to dashboard</a>
      </div>
    </div>
  );
}
