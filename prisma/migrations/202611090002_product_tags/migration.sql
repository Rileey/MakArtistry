-- CreateEnum
CREATE TYPE "ProductTagKind" AS ENUM ('EVENT', 'COLLECTION');

-- CreateTable
CREATE TABLE "ProductTag" (
    "id" TEXT NOT NULL,
    "kind" "ProductTagKind" NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "status" "ContentStatus" NOT NULL DEFAULT 'ACTIVE',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductTag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_ProductTags" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_ProductTags_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "ProductTag_kind_status_sortOrder_idx" ON "ProductTag"("kind", "status", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "ProductTag_kind_slug_key" ON "ProductTag"("kind", "slug");

-- CreateIndex
CREATE INDEX "_ProductTags_B_index" ON "_ProductTags"("B");

-- AddForeignKey
ALTER TABLE "_ProductTags" ADD CONSTRAINT "_ProductTags_A_fkey" FOREIGN KEY ("A") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ProductTags" ADD CONSTRAINT "_ProductTags_B_fkey" FOREIGN KEY ("B") REFERENCES "ProductTag"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Same protection as every other table: the app connects as postgres, and the public API roles get nothing.
ALTER TABLE "ProductTag" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "_ProductTags" ENABLE ROW LEVEL SECURITY;

-- The events and collections already named in the shop menu. Nothing is tagged yet.
INSERT INTO "ProductTag" ("id", "kind", "slug", "name", "sortOrder", "updatedAt") VALUES
  ('tag_event_weddings', 'EVENT', 'weddings', 'Weddings', 0, CURRENT_TIMESTAMP),
  ('tag_event_birthdays', 'EVENT', 'birthdays', 'Birthdays', 1, CURRENT_TIMESTAMP),
  ('tag_event_corporate', 'EVENT', 'corporate', 'Corporate', 2, CURRENT_TIMESTAMP),
  ('tag_event_celebrations', 'EVENT', 'celebrations', 'Celebrations', 3, CURRENT_TIMESTAMP),
  ('tag_collection_illustrations', 'COLLECTION', 'illustrations', 'Illustrations', 0, CURRENT_TIMESTAMP),
  ('tag_collection_keepsakes', 'COLLECTION', 'keepsakes', 'Keepsakes', 1, CURRENT_TIMESTAMP),
  ('tag_collection_event_suites', 'COLLECTION', 'event-suites', 'Event Suites', 2, CURRENT_TIMESTAMP);
