-- CreateTable
CREATE TABLE "MediaLibrary" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "folder" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MediaLibrary_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MediaLibrary_name_key" ON "MediaLibrary"("name");

-- CreateIndex
CREATE UNIQUE INDEX "MediaLibrary_folder_key" ON "MediaLibrary"("folder");

-- CreateIndex
CREATE INDEX "MediaAsset_folder_createdAt_idx" ON "MediaAsset"("folder", "createdAt");

-- AlterTable
ALTER TABLE "ContactSubmission" ADD COLUMN "reference" JSONB;

-- Same protection as every other table: the app connects as postgres, and the public API roles get nothing.
ALTER TABLE "MediaLibrary" ENABLE ROW LEVEL SECURITY;

-- The three libraries every file already belongs to.
INSERT INTO "MediaLibrary" ("id", "name", "folder", "updatedAt") VALUES
  ('library_products', 'Products', 'makartistry/products', CURRENT_TIMESTAMP),
  ('library_blog', 'Blog', 'makartistry/blog', CURRENT_TIMESTAMP),
  ('library_site_content', 'Site content', 'makartistry/site-content', CURRENT_TIMESTAMP);
