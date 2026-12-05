import assert from "node:assert/strict";
import test from "node:test";
import { blogBodySchema, docHasContent, docToText, emptyDoc, legacyToDoc, readTimeLabel, toArticleDoc } from "../src/lib/blog-body";

const legacy = { version: 1, intro: "Intro text", sections: [{ heading: "First", body: ["One", "Two"], image: "/images/a.png", items: ["Bullet"] }] };

test("legacy sections convert without losing anything, in order", () => {
  const doc = toArticleDoc(legacy, "A subtitle");
  assert.deepEqual(doc.content.map((node) => node.type), ["heading", "paragraph", "heading", "paragraph", "paragraph", "image", "bulletList"]);
  assert.equal(docToText(doc), "A subtitle Intro text First One Two Bullet");
});

test("a rich document round-trips through the schema", () => {
  const body = { version: 2, doc: { type: "doc", content: [{ type: "heading", attrs: { level: 4 }, content: [{ type: "text", text: "Hi", marks: [{ type: "bold" }, { type: "italic" }] }] }, { type: "orderedList", attrs: { start: 1 }, content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "x" }] }] }] }] } };
  const parsed = blogBodySchema.parse(body);
  assert.equal(parsed.version === 2 && parsed.doc.content.length, 2);
});

test("anything outside the whitelist is rejected", () => {
  const doc = (content: unknown[]) => ({ version: 2, doc: { type: "doc", content } });
  assert.throws(() => blogBodySchema.parse(doc([{ type: "html", content: "<script>" }])));
  assert.throws(() => blogBodySchema.parse(doc([{ type: "heading", attrs: { level: 5 } }])));
  assert.throws(() => blogBodySchema.parse(doc([{ type: "paragraph", content: [{ type: "text", text: "x", marks: [{ type: "link" }] }] }])));
  assert.throws(() => blogBodySchema.parse(doc([{ type: "image", attrs: { src: "javascript:alert(1)" } }])));
});

test("unknown attributes are stripped on save", () => {
  const parsed = blogBodySchema.parse({ version: 2, doc: { type: "doc", content: [{ type: "paragraph", attrs: { onclick: "x" }, content: [{ type: "text", text: "ok" }] }] } });
  assert.equal(JSON.stringify(parsed).includes("onclick"), false);
});

test("bad stored data becomes an empty body instead of a crash", () => {
  assert.deepEqual(toArticleDoc({ nonsense: true }), emptyDoc());
});

test("empty and read time helpers", () => {
  assert.equal(docHasContent(emptyDoc()), false);
  assert.equal(docHasContent(legacyToDoc({ intro: "x", sections: [] })), true);
  assert.equal(readTimeLabel(emptyDoc()), "1 min read");
});

test("images anywhere in the body are listed, and the body accepts only site or https images", async () => {
  const { docImages } = await import("../src/lib/blog-body");
  const doc = toArticleDoc({ version: 2, doc: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Hi" }] }, { type: "image", attrs: { src: "https://x/a.webp", alt: "A" } }, { type: "paragraph" }, { type: "image", attrs: { src: "/images/b.webp", alt: "" } }] } });
  assert.deepEqual(docImages(doc), ["https://x/a.webp", "/images/b.webp"]);
  assert.equal(blogBodySchema.safeParse({ version: 2, doc: { type: "doc", content: [{ type: "image", attrs: { src: "javascript:alert(1)" } }] } }).success, false);
});
