import { statSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { PrismaClient, type Prisma } from "@prisma/client";
import { hardcodedBlogArticles, hardcodedBlogCards } from "../src/lib/data/blog";
import { MEDIA_BASE } from "../src/lib/data/media";
import { defaultClientLogos, defaultDigitalCards, defaultFaqs, defaultOurStory, defaultPortfolio, defaultTeam, defaultTestimonials, defaultValues, pageDefaults } from "../src/lib/data/content-defaults";
import { products, shopCategories } from "../src/lib/data/products";
import { defaultHeroSlides } from "../src/lib/data/site-content";
import { UNTRACKED_STOCK } from "../src/lib/inventory";
import { slugify } from "../src/lib/slug";

// Moves the source-code catalogue into the database without changing what the site shows.
// It only adds what is missing, so running it again never overwrites edits made in the admin.

const prisma = new PrismaClient();

const FOLDERS = { products: "makartistry/products", blog: "makartistry/blog", site: "makartistry/site-content" };
const AUTHOR = { email: "mosope.kara@makartistry.invalid", name: "Mosope Kara", image: `${MEDIA_BASE}/makartistry/site-content/5C7A4470b.JPG` };
const MIME: Record<string, string> = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".gif": "image/gif" };

// These match the defaults each page uses when it has no database header.
const PAGE_HEADERS = [
  { pageKey: "contact", image: "/images/01JX68RBSP3GK9YPGB9APJXG67.webp", focalX: 50, focalY: 100, overlay: 0 },
  { pageKey: "custom-order", image: "/images/01JX68RBSP3GK9YPGB9APJXG67.webp", focalX: 50, focalY: 100, overlay: 0 },
  { pageKey: "faq", image: "/images/01JX68RBSP3GK9YPGB9APJXG67.webp", focalX: 50, focalY: 100, overlay: 0 },
  { pageKey: "get-inspired", image: "/images/01JX65CE0WHFZRHZY9T5986SR8.webp", focalX: 50, focalY: 100, overlay: 0 },
  { pageKey: "shop", image: "/images/01JWXN19NV4VB518KCBX9BJ7EM.webp", focalX: 50, focalY: 50, overlay: 50 },
  // The source header dims the image to 35% under a 55% overlay, which is about 84% overlay on its own.
  { pageKey: "blog", image: "/images/sec1b.png", focalX: 50, focalY: 50, overlay: 84 },
  { pageKey: "our-story", image: "/images/default-slide-3.webp", focalX: 50, focalY: 100, overlay: 35 },
];

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

async function main() {
  if (process.env.CONFIRM_LEGACY_IMPORT !== "YES") throw new Error("Set CONFIRM_LEGACY_IMPORT=YES after checking the target database.");
  const owner = await prisma.user.findFirst({ where: { userType: "STAFF", status: "ACTIVE", roles: { some: { role: { key: "OWNER" } } } } });
  if (!owner) throw new Error("Bootstrap an active owner before importing.");
  const editorRole = await prisma.role.findUniqueOrThrow({ where: { key: "EDITOR" } });
  const created = { categories: 0, products: 0, images: 0, posts: 0, slides: 0, headers: 0, content: 0, pages: 0 };

  const counts = await prisma.$transaction(async (tx) => {
    async function asset(path: string, folder: string, altText: string, size?: { width: number; height: number }) {
      // Records point at their own object, stored as <folder>/<file name>. SVGs stay in public/images because the bucket refuses them.
      const stored = !path.endsWith(".svg");
      const object = `${folder}/${basename(path)}`;
      const providerKey = stored ? `supabase/${object}` : `legacy/local/${folder.split("/")[1]}${path}`;
      const url = stored ? `${MEDIA_BASE}/${object}` : path;
      const existing = await tx.mediaAsset.findUnique({ where: { providerKey } });
      if (existing) return existing;
      created.images += 1;
      const byteSize = stored ? Number((await fetch(url, { method: "HEAD" })).headers.get("content-length")) || 0 : statSync(join(process.cwd(), "public", path)).size;
      return tx.mediaAsset.create({ data: { providerKey, url, secureUrl: url, kind: "IMAGE", mimeType: MIME[extname(path).toLowerCase()] ?? "image/webp", byteSize, altText, folder, uploaderId: owner!.id, ...size } });
    }

    for (const [sortOrder, category] of shopCategories.entries()) {
      const existing = await tx.productCategory.findUnique({ where: { slug: category.slug } });
      if (!existing) created.categories += 1;
      if (!existing) await tx.productCategory.create({ data: { slug: category.slug, name: category.name, tabs: category.tabs, variant: category.variant, sortOrder } });
    }
    if (!(await tx.productCategory.findUnique({ where: { slug: "digital-design" } }))) await tx.productCategory.create({ data: { slug: "digital-design", name: "Digital Design", tabs: ["All"], variant: "editorial", status: "ARCHIVED", sortOrder: shopCategories.length } });

    const listedOrder = new Map(shopCategories.flatMap((category) => category.products.map((slug, index) => [slug, index] as const)));
    for (const [index, product] of products.entries()) {
      if (await tx.product.findUnique({ where: { slug: product.slug } })) continue;
      const category = await tx.productCategory.findUniqueOrThrow({ where: { slug: product.categorySlug } });
      const fields = product.fields.map((field) => ({ ...field, options: field.options?.map((option) => ({ ...option, priceDelta: option.priceDelta == null ? undefined : Math.round(option.priceDelta * 100) })) }));
      const pricingRules = product.pricingRules.map((rule) => ({ ...rule, amount: Math.round(rule.amount * 100) }));
      const saved = await tx.product.create({ data: {
        slug: product.slug, title: product.title, subtitle: product.subtitle, description: product.description,
        basePriceKobo: product.price == null ? null : Math.round(product.price * 100), quoteOnly: product.price == null,
        layout: product.layout, status: "PUBLISHED", badge: product.badge === "custom" ? "custom" : null,
        isAvailable: product.badge !== "out-of-stock", availableQuantity: UNTRACKED_STOCK, isListed: listedOrder.has(product.slug),
        shippingNote: product.shippingNote, sortOrder: listedOrder.get(product.slug) ?? 100 + index,
        fields: fields as unknown as Prisma.InputJsonValue, pricingRules: pricingRules as unknown as Prisma.InputJsonValue,
        details: product.details as unknown as Prisma.InputJsonValue,
        relatedSlugs: product.related as unknown as Prisma.InputJsonValue, categoryId: category.id, publishedAt: new Date(),
      } });
      created.products += 1;
      for (const [imageIndex, image] of product.images.entries()) {
        const media = await asset(image, FOLDERS.products, product.title);
        await tx.productImage.create({ data: { productId: saved.id, mediaId: media.id, altText: product.title, sortOrder: imageIndex, isPrimary: imageIndex === 0 } });
      }
    }

    // A profile for the byline only. It has no password, so it cannot sign in.
    const author = (await tx.user.findUnique({ where: { email: AUTHOR.email } })) ?? (await tx.user.create({ data: { ...AUTHOR, userType: "STAFF", status: "ACTIVE", emailVerified: new Date(), roles: { create: { roleId: editorRole.id } } } }));
    for (const [index, card] of hardcodedBlogCards.entries()) {
      if (await tx.blogPost.findUnique({ where: { slug: card.id } })) continue;
      const article = hardcodedBlogArticles.find(({ slug }) => slug === card.id);
      const category = await tx.blogCategory.findFirstOrThrow({ where: { OR: [{ name: card.category }, { slug: slugify(card.category) }] } });
      const cover = await asset(card.image, FOLDERS.blog, article?.coverAlt ?? card.title);
      const body = { version: 1, intro: article?.intro ?? card.excerpt, sections: article?.sections ?? [], ...(article ? { readTime: article.readTime } : {}) };
      await tx.blogPost.create({ data: {
        slug: card.id, title: card.title, subtitle: article?.subtitle, excerpt: card.excerpt, body: body as unknown as Prisma.InputJsonValue,
        coverMediaId: cover.id, coverAlt: article?.coverAlt ?? card.title, categoryId: category.id, authorId: author.id, status: "PUBLISHED",
        featured: "featured" in card && Boolean(card.featured), publishedAt: daysAgo(91 + index),
      } });
      created.posts += 1;
    }

    if ((await tx.homeHeroSlide.count()) === 0) {
      for (const [sortOrder, slide] of defaultHeroSlides.entries()) {
        const image = await asset(slide.image, FOLDERS.site, slide.alt);
        await tx.homeHeroSlide.create({ data: { imageId: image.id, altText: slide.alt, title: slide.title, subtitle: slide.subtitle, description: slide.description, focalX: slide.focalX ?? 50, focalY: slide.focalY ?? 50, overlay: slide.overlay ?? 52, enabled: true, sortOrder, updatedById: owner!.id } });
        created.slides += 1;
      }
    }
    for (const header of PAGE_HEADERS) {
      if (await tx.pageHeader.findUnique({ where: { pageKey: header.pageKey } })) continue;
      const alt = `${header.pageKey.replace("-", " ")} page header`;
      const image = await asset(header.image, FOLDERS.site, alt);
      await tx.pageHeader.create({ data: { pageKey: header.pageKey, imageId: image.id, altText: alt, focalX: header.focalX, focalY: header.focalY, overlay: header.overlay, updatedById: owner!.id } });
      created.headers += 1;
    }
    // Lists and pages of editable copy. Each collection imports only while it is empty.
    async function collection(key: string, rows: { id: string }[], images: Record<string, string>) {
      if ((await tx.contentItem.count({ where: { collection: key } })) > 0) return;
      for (const [sortOrder, row] of rows.entries()) {
        const data = Object.fromEntries(Object.entries(row).filter(([field]) => field !== "id"));
        const values = data as Record<string, string | number>;
        for (const [field, altField] of Object.entries(images)) await asset(String(values[field]), FOLDERS.site, String(values[altField]), key === "portfolio" ? { width: Number(values.width), height: Number(values.height) } : undefined);
        await tx.contentItem.create({ data: { collection: key, sortOrder, data: data as Prisma.InputJsonValue } });
        created.content += 1;
      }
    }
    await collection("faq", defaultFaqs, {});
    await collection("testimonial", defaultTestimonials, { avatar: "name" });
    await collection("portfolio", defaultPortfolio, { image: "title" });
    await collection("digital-card", defaultDigitalCards, { image: "title" });
    await collection("team", defaultTeam, { image: "name" });
    await collection("value", defaultValues, { icon: "title" });
    await collection("client-logo", defaultClientLogos, { image: "alt" });
    const pages = Object.entries(pageDefaults);
    for (const [sortOrder, [key, data]] of pages.entries()) {
      if (await tx.contentItem.findUnique({ where: { collection_key: { collection: "page", key } } })) continue;
      await tx.contentItem.create({ data: { collection: "page", key, sortOrder, data: data as Prisma.InputJsonValue } });
      created.pages += 1;
    }
    for (const [path, alt] of [[defaultOurStory.whatImage, "What we do"], [defaultOurStory.whyImage, "Why we do it"], [defaultOurStory.portrait, "Founder portrait"]]) await asset(path, FOLDERS.site, alt);

    await tx.auditLog.create({ data: { actorId: owner!.id, action: "catalogue.imported", entityType: "Import", afterData: created } });
    return created;
  }, { timeout: 120_000, maxWait: 20_000 });

  console.log("Imported:", counts);
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
