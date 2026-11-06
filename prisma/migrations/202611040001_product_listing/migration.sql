-- Products can stay reachable by link without appearing in the shop's category rows.
ALTER TABLE "Product" ADD COLUMN "isListed" BOOLEAN NOT NULL DEFAULT true;
