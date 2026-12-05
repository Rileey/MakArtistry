"use client";

import Image from "@tiptap/extension-image";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { AnimatePresence } from "framer-motion";
import { Bold, Heading1, Heading2, Heading3, Heading4, ImagePlus, Italic, List, ListOrdered, Pilcrow, Redo2, Undo2, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { ArticleImageDialog, type ArticleImages } from "@/components/admin/ArticleImageDialog";
import type { ArticleDoc } from "@/lib/blog-body";

const HEADINGS: { level: 1 | 2 | 3 | 4; icon: LucideIcon }[] = [
  { level: 1, icon: Heading1 },
  { level: 2, icon: Heading2 },
  { level: 3, icon: Heading3 },
  { level: 4, icon: Heading4 },
];

function ToolButton({ label, icon: Icon, active, disabled, onClick }: { label: string; icon: LucideIcon; active?: boolean; disabled?: boolean; onClick: (event: React.MouseEvent<HTMLButtonElement>) => void }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      // Keeps the text selection in the editor when a tool is pressed.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`flex size-8 items-center justify-center rounded-md transition-colors disabled:opacity-30 ${active ? "bg-charcoal text-white" : "text-ink-soft hover:bg-canvas-soft hover:text-ink"}`}
    >
      <Icon className="size-4" strokeWidth={2} aria-hidden="true" />
    </button>
  );
}

const Divider = () => <span aria-hidden="true" className="mx-1 h-5 w-px bg-line" />;

// Images can be added only where the page that shows this text renders them, which is articles.
export function RichTextEditor({ initialDoc, onChange, label, images }: { initialDoc: ArticleDoc; onChange: (doc: ArticleDoc) => void; label: string; images?: ArticleImages }) {
  const [imageDialog, setImageDialog] = useState<HTMLElement | null>(null);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3, 4] }, blockquote: false, code: false, codeBlock: false, horizontalRule: false, strike: false, link: false, underline: false }),
      Image,
    ],
    content: initialDoc,
    editorProps: {
      attributes: { class: "article-body min-h-96 px-4 py-3 outline-none", "aria-label": label, "aria-multiline": "true", role: "textbox" },
      // Pasted web images would point at files we do not host.
      transformPastedHTML: (html) => html.replace(/<img\b[^>]*>/gi, ""),
    },
    onUpdate: ({ editor: current }) => onChange(current.getJSON() as ArticleDoc),
  });

  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current?.isActive("bold") ?? false,
      italic: current?.isActive("italic") ?? false,
      paragraph: current?.isActive("paragraph") ?? false,
      heading: HEADINGS.find(({ level }) => current?.isActive("heading", { level }))?.level,
      bullet: current?.isActive("bulletList") ?? false,
      ordered: current?.isActive("orderedList") ?? false,
      image: current?.isActive("image") ?? false,
      canUndo: current?.can().undo() ?? false,
      canRedo: current?.can().redo() ?? false,
    }),
  });

  return (
    <div className="rounded-lg border border-line-strong bg-white transition-[border-color,box-shadow] focus-within:border-mauve focus-within:ring-3 focus-within:ring-mauve/15">
      <div role="toolbar" aria-label="Formatting" className="admin-glass sticky top-0 z-10 flex flex-wrap items-center gap-0.5 rounded-t-lg border-b border-line px-1.5 py-1 max-lg:top-13">
        <ToolButton label="Bold" icon={Bold} active={state?.bold} onClick={() => editor?.chain().focus().toggleBold().run()} />
        <ToolButton label="Italic" icon={Italic} active={state?.italic} onClick={() => editor?.chain().focus().toggleItalic().run()} />
        <Divider />
        <ToolButton label="Normal text" icon={Pilcrow} active={state?.paragraph} onClick={() => editor?.chain().focus().setParagraph().run()} />
        {HEADINGS.map(({ level, icon }) => (
          <ToolButton key={level} label={`Heading ${level}`} icon={icon} active={state?.heading === level} onClick={() => editor?.chain().focus().toggleHeading({ level }).run()} />
        ))}
        <Divider />
        <ToolButton label="Bullet list" icon={List} active={state?.bullet} onClick={() => editor?.chain().focus().toggleBulletList().run()} />
        <ToolButton label="Numbered list" icon={ListOrdered} active={state?.ordered} onClick={() => editor?.chain().focus().toggleOrderedList().run()} />
        {images && (
          <>
            <Divider />
            <ToolButton label="Add image" icon={ImagePlus} active={state?.image} onClick={(event) => setImageDialog(event.currentTarget)} />
          </>
        )}
        <Divider />
        <ToolButton label="Undo" icon={Undo2} disabled={!state?.canUndo} onClick={() => editor?.chain().focus().undo().run()} />
        <ToolButton label="Redo" icon={Redo2} disabled={!state?.canRedo} onClick={() => editor?.chain().focus().redo().run()} />
      </div>
      <EditorContent editor={editor} />
      <AnimatePresence>
        {images && imageDialog && (
          <ArticleImageDialog
            images={images}
            trigger={imageDialog}
            onClose={() => setImageDialog(null)}
            onInsert={(image) => {
              setImageDialog(null);
              editor?.chain().focus().setImage(image).run();
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
