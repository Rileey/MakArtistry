-- Files customers attach to orders and quote requests. The files live in a private bucket.
CREATE TABLE "CustomerUpload" (
    "id" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "byteSize" INTEGER NOT NULL,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "ipHash" TEXT NOT NULL,
    "orderId" TEXT,
    "customOrderRequestId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CustomerUpload_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "CustomerUpload_path_key" ON "CustomerUpload"("path");
CREATE INDEX "CustomerUpload_ipHash_createdAt_idx" ON "CustomerUpload"("ipHash", "createdAt");
CREATE INDEX "CustomerUpload_orderId_idx" ON "CustomerUpload"("orderId");
CREATE INDEX "CustomerUpload_customOrderRequestId_idx" ON "CustomerUpload"("customOrderRequestId");
ALTER TABLE "CustomerUpload" ADD CONSTRAINT "CustomerUpload_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "CustomerUpload" ADD CONSTRAINT "CustomerUpload_customOrderRequestId_fkey" FOREIGN KEY ("customOrderRequestId") REFERENCES "CustomOrderRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;
