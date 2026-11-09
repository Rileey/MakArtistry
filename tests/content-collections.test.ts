import assert from "node:assert/strict";
import test from "node:test";
import { CONTENT_COLLECTIONS, PAGE_KEYS, fieldsFor, getCollection, validateContent } from "../src/lib/content/collections";
import { defaultDigitalCards, defaultFaqs, defaultLegal, defaultOurStory, defaultPortfolio, defaultTeam, defaultTestimonials } from "../src/lib/data/content-defaults";

test("every default passes its own collection rules, so an import cannot be rejected", () => {
  const check = (key: string, rows: object[]) => { const fields = fieldsFor(getCollection(key)!); for (const row of rows) validateContent(fields, row as Record<string, unknown>); };
  check("faq", defaultFaqs); check("testimonial", defaultTestimonials); check("portfolio", defaultPortfolio); check("digital-card", defaultDigitalCards); check("team", defaultTeam);
});

test("homepage FAQs keep their order", () => {
  const home = defaultFaqs.filter(({ showOnHome }) => showOnHome).sort((a, b) => a.homeOrder - b.homeOrder);
  assert.equal(home.length, 5);
  assert.equal(home[0].question, "What is your minimum order quantity (MOQ)?");
  assert.equal(home[4].question, "How do I talk to a representative?");
});

test("collections reject missing required text and bad links", () => {
  const faq = fieldsFor(getCollection("faq")!);
  assert.throws(() => validateContent(faq, { question: "", answer: "x", category: "General", showOnHome: false, homeOrder: 0 }));
  assert.throws(() => validateContent(fieldsFor(getCollection("digital-card")!), { title: "x", description: "y", image: "/images/a.png", href: "javascript:alert(1)" }));
});

test("collection keys are unique", () => {
  assert.equal(new Set(CONTENT_COLLECTIONS.map(({ key }) => key)).size, CONTENT_COLLECTIONS.length);
});

test("no HTML entities leak into stored wording", () => {
  const text = JSON.stringify([defaultFaqs, defaultTestimonials, defaultTeam, defaultLegal, defaultOurStory, defaultDigitalCards]);
  assert.equal(/&(quot|apos|amp|nbsp|#\d+);/.test(text), false);
});

test("every text page validates and has defaults", async () => {
  const { pageDefaults } = await import("../src/lib/data/content-defaults");
  const pages = getCollection("page")!;
  for (const key of PAGE_KEYS) validateContent(fieldsFor(pages, key), pageDefaults[key] as Record<string, unknown>);
  assert.equal(Object.keys(pageDefaults).sort().join(), [...PAGE_KEYS].sort().join());
});

test("new collections accept their defaults", async () => {
  const { defaultValues, defaultClientLogos } = await import("../src/lib/data/content-defaults");
  for (const row of defaultValues) validateContent(fieldsFor(getCollection("value")!), row);
  for (const row of defaultClientLogos) validateContent(fieldsFor(getCollection("client-logo")!), row);
});

test("optional portfolio fields accept empty values and a list of photos", () => {
  const fields = getCollection("portfolio")!.fields;
  const base = { title: "Asoebi Box", image: "https://x/a.webp", categories: ["Boxes & Packaging"], description: "", gallery: [], client: "", clientLogo: "", shopHref: "" };
  assert.deepEqual(validateContent(fields, base).gallery, []);
  assert.deepEqual(validateContent(fields, { ...base, gallery: ["https://x/b.webp"] }).gallery, ["https://x/b.webp"]);
  assert.throws(() => validateContent(fields, { ...base, shopHref: "javascript:alert(1)" }));
  assert.throws(() => validateContent(fields, { ...base, gallery: ["javascript:alert(1)"] }));
  assert.throws(() => validateContent(fields, { ...base, image: "" }));
});
