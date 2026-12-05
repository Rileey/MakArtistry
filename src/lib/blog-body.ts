import { z } from "zod";

// Article bodies are stored as a whitelisted document tree, never as raw HTML.
// Version 1 posts used sections. They stay readable and convert to this format on load.

const textSchema = z.object({
  type: z.literal("text"),
  text: z.string().min(1).max(20000),
  marks: z.array(z.object({ type: z.enum(["bold", "italic"]) })).optional(),
});
const hardBreakSchema = z.object({ type: z.literal("hardBreak") });
const inlineSchema = z.discriminatedUnion("type", [textSchema, hardBreakSchema]);

const paragraphSchema = z.object({ type: z.literal("paragraph"), content: z.array(inlineSchema).optional() });
const headingSchema = z.object({
  type: z.literal("heading"),
  attrs: z.object({ level: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]) }),
  content: z.array(inlineSchema).optional(),
});
const imageSchema = z.object({
  type: z.literal("image"),
  attrs: z.object({
    src: z.string().max(1000).regex(/^(\/images\/|https:\/\/)/),
    alt: z.string().max(300).nullish(),
  }),
});

export type InlineNode = z.infer<typeof inlineSchema>;
export type ListItemNode = { type: "listItem"; content: (ParagraphNode | ListNode)[] };
export type ListNode = { type: "bulletList" | "orderedList"; content: ListItemNode[] };
type ParagraphNode = z.infer<typeof paragraphSchema>;
type HeadingNode = z.infer<typeof headingSchema>;
type ImageNode = z.infer<typeof imageSchema>;
export type BlockNode = ParagraphNode | HeadingNode | ImageNode | ListNode;
export type ArticleDoc = { type: "doc"; content: BlockNode[] };

const listSchema: z.ZodType<ListNode> = z.lazy(() =>
  z.object({ type: z.enum(["bulletList", "orderedList"]), content: z.array(listItemSchema).min(1) }),
);
const listItemSchema: z.ZodType<ListItemNode> = z.lazy(() =>
  z.object({ type: z.literal("listItem"), content: z.array(z.union([paragraphSchema, listSchema])).min(1) }),
);
const blockSchema = z.union([paragraphSchema, headingSchema, imageSchema, listSchema]);

export const articleDocSchema = z.object({ type: z.literal("doc"), content: z.array(blockSchema).max(5000) });

const legacySectionSchema = z.object({
  heading: z.string().trim().min(1).max(250),
  body: z.array(z.string().trim().min(1).max(10000)).min(1),
  image: z.string().trim().max(1000).optional(),
  items: z.array(z.string().trim().min(1).max(1000)).optional(),
});
const legacyBlogBodySchema = z.object({
  version: z.literal(1),
  intro: z.string().trim().max(10000),
  sections: z.array(legacySectionSchema).max(100),
  readTime: z.string().max(30).optional(),
});
const richBlogBodySchema = z.object({ version: z.literal(2), doc: articleDocSchema });
export const blogBodySchema = z.discriminatedUnion("version", [legacyBlogBodySchema, richBlogBodySchema]);

export type LegacyBlogBody = z.infer<typeof legacyBlogBodySchema>;

const paragraph = (text: string): ParagraphNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const heading = (level: 1 | 2 | 3 | 4, text: string): HeadingNode => ({ type: "heading", attrs: { level }, content: [{ type: "text", text }] });

// The old subtitle and intro have no field of their own now, so they move to the top of the body.
export function legacyToDoc(body: Pick<LegacyBlogBody, "intro" | "sections">, subtitle?: string | null): ArticleDoc {
  const content: BlockNode[] = [];
  if (subtitle?.trim()) content.push(heading(2, subtitle.trim()));
  if (body.intro.trim()) content.push(paragraph(body.intro.trim()));
  for (const section of body.sections) {
    if (section.heading.trim()) content.push(heading(2, section.heading.trim()));
    for (const text of section.body) if (text.trim()) content.push(paragraph(text.trim()));
    if (section.image?.trim()) content.push({ type: "image", attrs: { src: section.image.trim(), alt: "" } });
    if (section.items?.length) content.push({ type: "bulletList", content: section.items.map((item) => ({ type: "listItem", content: [paragraph(item)] })) });
  }
  return { type: "doc", content };
}

export const emptyDoc = (): ArticleDoc => ({ type: "doc", content: [{ type: "paragraph" }] });

export function toArticleDoc(raw: unknown, subtitle?: string | null): ArticleDoc {
  const parsed = blogBodySchema.safeParse(raw);
  if (!parsed.success) return emptyDoc();
  if (parsed.data.version === 2) return parsed.data.doc;
  const doc = legacyToDoc(parsed.data, subtitle);
  return doc.content.length ? doc : emptyDoc();
}

function collectText(node: BlockNode | ListItemNode | InlineNode, out: string[]) {
  if (node.type === "text") out.push(node.text);
  else if ("content" in node && node.content) for (const child of node.content) collectText(child, out);
}

// Imported posts keep their original read time and intro until someone edits the body.
export function legacyBodyDetails(raw: unknown) {
  const parsed = blogBodySchema.safeParse(raw);
  return parsed.success && parsed.data.version === 1 ? parsed.data : undefined;
}

export function docToText(doc: ArticleDoc) {
  const out: string[] = [];
  for (const node of doc.content) collectText(node, out);
  return out.join(" ").trim();
}

export const docImages = (doc: ArticleDoc) => doc.content.flatMap((node) => (node.type === "image" ? [node.attrs.src] : []));

export const docHasContent = (doc: ArticleDoc) => docToText(doc).length > 0 || doc.content.some(({ type }) => type === "image");

export function readTimeLabel(doc: ArticleDoc) {
  const words = docToText(doc).split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.ceil(words / 220))} min read`;
}
