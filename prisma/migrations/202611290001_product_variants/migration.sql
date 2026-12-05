-- Extra variants of a product. The Product row itself stays variant 1, so existing products are untouched.
CREATE TABLE "ProductVariant" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT NOT NULL DEFAULT '',
    "description" TEXT NOT NULL DEFAULT '',
    "basePriceKobo" INTEGER,
    "quoteOnly" BOOLEAN NOT NULL DEFAULT false,
    "layout" TEXT NOT NULL DEFAULT 'simple',
    "categoryId" TEXT,
    "badge" TEXT,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "availableQuantity" INTEGER NOT NULL DEFAULT 0,
    "shippingNote" TEXT NOT NULL DEFAULT '',
    "seoTitle" TEXT,
    "seoDescription" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "options" JSONB NOT NULL,
    "fields" JSONB NOT NULL,
    "pricingRules" JSONB NOT NULL,
    "details" JSONB NOT NULL,
    "relatedSlugs" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductVariant_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ProductVariantImage" (
    "id" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "mediaId" TEXT NOT NULL,
    "altText" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "ProductVariantImage_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ProductVariant_slug_key" ON "ProductVariant"("slug");
CREATE INDEX "ProductVariant_productId_sortOrder_idx" ON "ProductVariant"("productId", "sortOrder");
CREATE INDEX "ProductVariant_categoryId_idx" ON "ProductVariant"("categoryId");
CREATE INDEX "ProductVariantImage_variantId_sortOrder_idx" ON "ProductVariantImage"("variantId", "sortOrder");
CREATE INDEX "ProductVariantImage_mediaId_idx" ON "ProductVariantImage"("mediaId");
CREATE UNIQUE INDEX "ProductVariantImage_variantId_mediaId_key" ON "ProductVariantImage"("variantId", "mediaId");

ALTER TABLE "ProductVariant" ADD CONSTRAINT "ProductVariant_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProductVariant" ADD CONSTRAINT "ProductVariant_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ProductCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ProductVariantImage" ADD CONSTRAINT "ProductVariantImage_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProductVariantImage" ADD CONSTRAINT "ProductVariantImage_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Variant 1's authored Option cards live on the Product row itself.
ALTER TABLE "Product" ADD COLUMN "options" JSONB;

-- Variants carry their own events and collections, because each one lists in the shop on its own.
CREATE TABLE "_ProductVariantTags" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_ProductVariantTags_AB_pkey" PRIMARY KEY ("A","B")
);
CREATE INDEX "_ProductVariantTags_B_index" ON "_ProductVariantTags"("B");
ALTER TABLE "_ProductVariantTags" ADD CONSTRAINT "_ProductVariantTags_A_fkey" FOREIGN KEY ("A") REFERENCES "ProductTag"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "_ProductVariantTags" ADD CONSTRAINT "_ProductVariantTags_B_fkey" FOREIGN KEY ("B") REFERENCES "ProductVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
