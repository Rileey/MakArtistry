-- Editable site content: lists such as FAQs, and single pages such as the legal text.
CREATE TABLE "ContentItem" (
    "id" TEXT NOT NULL,
    "collection" TEXT NOT NULL,
    "key" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "data" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ContentItem_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ContentItem_collection_key_key" ON "ContentItem"("collection", "key");
CREATE INDEX "ContentItem_collection_enabled_sortOrder_idx" ON "ContentItem"("collection", "enabled", "sortOrder");
