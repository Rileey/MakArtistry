import { z } from "zod";
import { articleDocSchema } from "@/lib/blog-body";

// Each kind of editable content is described here once. The admin form, validation and
// save action all read these definitions, so a new kind needs only a new entry.

export type ContentField = {
  name: string;
  label: string;
  type: "text" | "textarea" | "url" | "number" | "checkbox" | "select" | "multiselect" | "image" | "images" | "rich";
  required?: boolean;
  hint?: string;
  options?: readonly string[];
  // The most photos an "images" field takes.
  max?: number;
  // Ticked on a new item and on saved items from before the box existed.
  defaultChecked?: boolean;
  // An older field this one replaced, read until the item is saved again.
  from?: string;
};

export type ContentCollection = {
  key: string;
  label: string;
  singular: string;
  description: string;
  titleField: string;
  subtitleField?: string;
  // Fixed pages: edited in place, never added, reordered or deleted.
  singleton?: boolean;
  fields: ContentField[];
  paths: string[];
};

const PORTFOLIO_OPTIONS = ["Boxes & Packaging", "Digital Design", "Cards & Prints", "Journals"] as const;
const FAQ_OPTIONS = ["General", "Products", "Services", "Shipping", "Design"] as const;
const LEGAL_FIELDS: ContentField[] = [
  { name: "title", label: "Title", type: "text", required: true },
  { name: "updated", label: "Last updated", type: "text", required: true, hint: "Shown under the title, for example June 2026." },
  { name: "body", label: "Body", type: "rich", required: true, hint: "Each Heading 2 starts a new numbered section." },
];

export const CONTENT_COLLECTIONS: ContentCollection[] = [
  {
    key: "faq", label: "FAQs", singular: "FAQ", description: "Questions on the FAQ page and the homepage.", titleField: "question", subtitleField: "categories", paths: ["/", "/faq"],
    fields: [
      { name: "question", label: "Question", type: "text", required: true },
      { name: "answer", label: "Answer", type: "textarea", required: true },
      { name: "categories", label: "Categories", type: "multiselect", required: true, options: FAQ_OPTIONS, from: "category", hint: "The FAQ page shows this question under each one ticked." },
      { name: "showOnHome", label: "Also show on the homepage", type: "checkbox" },
      { name: "homeOrder", label: "Homepage position", type: "number", hint: "Lower numbers appear first." },
    ],
  },
  {
    key: "testimonial", label: "Testimonials", singular: "testimonial", description: "Customer quotes on the homepage.", titleField: "name", subtitleField: "company", paths: ["/"],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "company", label: "Role or company", type: "text", required: true },
      { name: "quote", label: "Quote", type: "textarea", required: true },
      { name: "avatar", label: "Photo", type: "image", required: true },
    ],
  },
  {
    key: "portfolio", label: "Portfolio", singular: "portfolio item", description: "Projects on the Get Inspired page.", titleField: "title", paths: ["/get-inspired"],
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "image", label: "Image", type: "image", required: true },
      { name: "categories", label: "Categories", type: "multiselect", required: true, options: PORTFOLIO_OPTIONS },
      { name: "description", label: "Description", type: "textarea", hint: "Shown in the slideshow under the title." },
      { name: "gallery", label: "More photos", type: "images", max: 3, hint: "Up to 3, shown after the main image. The slideshow shows 4 photos at most." },
      { name: "client", label: "Made for", type: "text", hint: "The client's name. Shown in the slideshow." },
      { name: "clientLogo", label: "Client logo", type: "image", hint: "Shown instead of the name when chosen." },
      { name: "showShopNow", label: "Show the Shop Now button", type: "checkbox", defaultChecked: true },
      { name: "shopHref", label: "Shop Now link", type: "url", hint: "Leave empty to link to the shop page for the first category." },
    ],
  },
  {
    key: "digital-card", label: "Digital design", singular: "digital design card", description: "Cards in the Digital Design section of the shop.", titleField: "title", subtitleField: "description", paths: ["/shop", "/shop/category/[slug]"],
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "description", label: "Description", type: "textarea", required: true },
      { name: "image", label: "Image", type: "image", required: true },
      { name: "href", label: "Link", type: "url", required: true, hint: "A page on this site, for example /shop/event-logo." },
    ],
  },
  {
    key: "team", label: "Team", singular: "team member", description: "People on the Our Story page.", titleField: "name", subtitleField: "role", paths: ["/our-story"],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "role", label: "Role", type: "text", required: true },
      { name: "image", label: "Photo", type: "image", required: true },
    ],
  },
  {
    key: "value", label: "Values", singular: "value", description: "The dark strip of values on the homepage.", titleField: "title", subtitleField: "text", paths: ["/"],
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "text", label: "Text", type: "textarea", required: true },
      { name: "icon", label: "Icon", type: "image", required: true },
    ],
  },
  {
    key: "client-logo", label: "Client logos", singular: "client logo", description: "The scrolling logos on the homepage and Our Story.", titleField: "alt", paths: ["/", "/our-story"],
    fields: [
      { name: "alt", label: "Client name", type: "text", required: true },
      { name: "image", label: "Logo", type: "image", required: true },
    ],
  },
  {
    key: "page", label: "Pages", singular: "page", description: "Page wording, contact details, Our Story and the legal pages.", titleField: "title", singleton: true, paths: [],
    fields: [],
  },
];

const OUR_STORY_FIELDS: ContentField[] = [
  { name: "title", label: "Page name", type: "text", required: true },
  { name: "introHeading", label: "Intro heading", type: "text", required: true },
  { name: "intro", label: "Intro", type: "rich", required: true },
  { name: "whatHeading", label: "What we do heading", type: "text", required: true },
  { name: "what", label: "What we do", type: "rich", required: true },
  { name: "whatImage", label: "What we do image", type: "image", required: true },
  { name: "whyHeading", label: "Why we do it heading", type: "text", required: true },
  { name: "why", label: "Why we do it", type: "rich", required: true },
  { name: "whyImage", label: "Why we do it image", type: "image", required: true },
  { name: "brandHeading", label: "Team section heading", type: "text", required: true },
  { name: "greetingHeading", label: "Founder greeting heading", type: "text", required: true },
  { name: "greeting", label: "Founder message", type: "rich", required: true, hint: "Bold text shows in mauve here." },
  { name: "signature", label: "Founder signature", type: "text", required: true },
  { name: "statOneValue", label: "First stat", type: "text", required: true },
  { name: "statOneLabel", label: "First stat label", type: "text", required: true },
  { name: "statTwoValue", label: "Second stat", type: "text", required: true },
  { name: "statTwoLabel", label: "Second stat label", type: "text", required: true },
  { name: "portrait", label: "Founder photo", type: "image", required: true },
  { name: "quoteLineOne", label: "Closing quote, first line", type: "text", required: true },
  { name: "quoteLineTwo", label: "Closing quote, second line", type: "text", required: true },
  { name: "quoteAuthor", label: "Quote author", type: "text", required: true },
  { name: "quoteRole", label: "Quote author role", type: "text", required: true },
  { name: "ctaTitle", label: "Call to action heading", type: "text", required: true },
  { name: "ctaButton", label: "Call to action button", type: "text", required: true },
];

const text = (name: string, label: string, hint?: string): ContentField => ({ name, label, type: "text", required: true, hint });
const area = (name: string, label: string): ContentField => ({ name, label, type: "textarea", required: true });
const link = (name: string, label: string, hint?: string): ContentField => ({ name, label, type: "url", required: true, hint });

const PAGE_FIELDS: Record<string, ContentField[]> = {
  "our-story": OUR_STORY_FIELDS,
  home: [
    text("productsHeading", "Products heading"),
    text("stepsHeading", "Steps heading"), area("stepsIntro", "Steps intro"), text("stepsButton", "Steps button"),
    text("testimonialsHeading", "Testimonials heading"), area("testimonialsIntro", "Testimonials intro"),
    text("faqHeading", "FAQ heading"), area("faqIntro", "FAQ intro"), text("faqPromptBefore", "FAQ prompt, before the link"), text("faqLinkText", "FAQ prompt, link text"), text("faqPromptAfter", "FAQ prompt, after the link"),
    text("ctaTitle", "Call to action heading"), area("ctaDescription", "Call to action text"), text("ctaButton", "Call to action button"),
    text("blogHeading", "Blog heading"), area("blogIntro", "Blog intro"),
  ],
  shop: [
    text("customTitle", "Custom order heading"), text("customLineOne", "Custom order, first line"), text("customLineTwo", "Custom order, second line"), text("customButton", "Custom order button"),
    text("needMoreHeading", "Category page, \"Need More?\" heading"),
    text("digitalHeading", "Digital design heading"), area("digitalIntro", "Digital design intro"), text("digitalButton", "Digital design card button"),
    area("quote", "Quote"), text("quoteAuthor", "Quote author"), text("quoteRole", "Quote author role"),
  ],
  "get-inspired": [text("gridHeading", "Heading above the portfolio"), text("quoteLineOne", "Quote, first line"), text("quoteLineTwo", "Quote, second line"), text("quoteAuthor", "Quote author"), { name: "quoteRole", label: "Quote author role", type: "text" }],
  faq: [text("heading", "Heading"), area("intro", "Intro")],
  blog: [text("listHeading", "Heading above the posts")],
  contact: [area("intro", "Text above the form"), text("ctaTitle", "Call to action heading"), text("ctaLineOne", "Call to action, first line"), text("ctaLineTwo", "Call to action, second line"), text("ctaButton", "Call to action button")],
  "digital-product": [
    area("enquiryText", "Text above Make Enquiry"), area("enquiryNote", "Note below Make Enquiry"), area("confirmText", "Review text, products with a price"), area("quoteConfirmText", "Review text, quote products"),
    text("quoteDoneTitle", "Heading after a quote request"), area("quoteDoneText", "Text after a quote request"),
  ],
  "digital-illustration": [
    text("heading", "Page heading"), area("intro", "Page intro"), text("chooseHeading", "Heading above the types"), area("chooseIntro", "Text above the types"),
    text("tourOneTitle", "First hint heading"), area("tourOneText", "First hint text"), text("tourTwoTitle", "Second hint heading"), area("tourTwoText", "Second hint text"),
    text("customizeHeading", "Customize heading"), text("stepOne", "Step 1 name"), text("stepTwo", "Step 2 name"), text("stepThree", "Step 3 name"), area("confirmText", "Review step text"),
    text("examplesLink", "Examples link"), text("examplesTitle", "Examples heading"), area("examplesText", "Examples text"),
    { name: "exampleOne", label: "First example image", type: "image", required: true }, { name: "exampleTwo", label: "Second example image", type: "image", required: true }, { name: "exampleThree", label: "Third example image", type: "image", required: true },
    text("cancelTitle", "Cancel popup heading"), area("cancelText", "Cancel popup text"),
  ],
  "product-page": [
    text("relatedHeading", "\"You may also like\" heading"),
    { name: "relatedLayout", label: "\"You may also like\" layout", type: "select", required: true, options: ["commerce", "editorial"], hint: "Commerce shows Add to Cart on each card. Editorial shows a cleaner image card." },
  ],
  "site-details": [
    text("phone", "Phone number"), link("phoneLink", "Phone link", "Starts with tel: and has no spaces, for example tel:+2347069356045."), text("email", "Email"),
    text("contactAddress", "Address on the contact page"), text("footerAddress", "Address in the footer"), link("mapsUrl", "Map link"),
    link("instagram", "Instagram link"), link("x", "X link"), link("facebook", "Facebook link"), link("tiktok", "TikTok link"), link("pinterest", "Pinterest link"),
    area("newsletterText", "Footer newsletter text"), text("contactIntro", "Footer contact text"), text("copyright", "Copyright line"),
  ],
};

export const PAGE_KEYS = ["product-page", "digital-illustration", "digital-product", "home", "shop", "get-inspired", "faq", "blog", "contact", "site-details", "our-story", "privacy-policy", "shipping-policy", "terms-of-service"] as const;

export const getCollection = (key: string) => CONTENT_COLLECTIONS.find((collection) => collection.key === key);

export function fieldsFor(collection: ContentCollection, itemKey?: string | null) {
  if (collection.key !== "page") return collection.fields;
  return PAGE_FIELDS[itemKey ?? ""] ?? LEGAL_FIELDS;
}

const IMAGE_PATH = /^(\/images\/|https:\/\/)/;
const optional = (field: ContentField, schema: z.ZodString) => (field.required ? schema : schema.or(z.literal("")));

function fieldSchema(field: ContentField): z.ZodType {
  switch (field.type) {
    case "number": return z.coerce.number().int().min(0).max(100000);
    case "checkbox": return z.boolean();
    case "select": return z.enum(field.options as [string, ...string[]]);
    case "multiselect": return z.array(z.enum(field.options as [string, ...string[]])).min(field.required ? 1 : 0, `Tick at least one option under ${field.label}.`);
    case "image": return optional(field, z.string().regex(IMAGE_PATH, `Choose ${field.label.toLowerCase()}.`).max(1000));
    case "images": return z.array(z.string().regex(IMAGE_PATH).max(1000)).max(field.max ?? 12, `Choose up to ${field.max ?? 12} photos for ${field.label.toLowerCase()}.`);
    case "url": return optional(field, z.string().trim().regex(/^(\/|https:\/\/|tel:\+?\d+$)/, "Links start with /, https:// or tel:.").max(500));
    case "rich": return articleDocSchema;
    default: {
      const text = z.string().trim().max(field.type === "textarea" ? 5000 : 300);
      return field.required ? text.min(1, `${field.label} is required.`) : text;
    }
  }
}

// A saved value, or for an item saved before the field existed, what it had instead.
export function readField(field: ContentField, data: Record<string, unknown>): unknown {
  const value = data[field.name] ?? (field.from ? data[field.from] : undefined);
  if (value === undefined) return field.type === "checkbox" && field.defaultChecked ? true : undefined;
  if (field.type === "multiselect" && typeof value === "string") return [value];
  return value;
}

export function validateContent(fields: ContentField[], raw: Record<string, unknown>) {
  return z.object(Object.fromEntries(fields.map((field) => [field.name, field.required ? fieldSchema(field) : fieldSchema(field).optional()]))).parse(raw);
}
