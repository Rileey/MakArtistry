-- Add explicit, server-enforced catalogue availability and inventory.
ALTER TABLE "Product"
ADD COLUMN "isAvailable" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "availableQuantity" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "Product"
ADD CONSTRAINT "Product_availableQuantity_nonnegative"
CHECK ("availableQuantity" >= 0);
