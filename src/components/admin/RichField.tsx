"use client";

import { useState } from "react";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import type { ArticleDoc } from "@/lib/blog-body";

export function RichField({ name, label, initialDoc }: { name: string; label: string; initialDoc: ArticleDoc }) {
  const [doc, setDoc] = useState(initialDoc);
  return (
    <>
      <input type="hidden" name={name} value={JSON.stringify(doc)} />
      <RichTextEditor label={label} initialDoc={initialDoc} onChange={setDoc} />
    </>
  );
}
