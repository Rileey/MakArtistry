import "server-only";
import type { Prisma } from "@prisma/client";
import { abandonedCutoffs, uploadIdsIn } from "@/lib/customer-uploads";
import { prisma } from "@/lib/db";
import { CUSTOMER_BUCKET, createSignedReadUrl, removeObjects } from "@/lib/storage";

// Links verified, unclaimed files to a record. A file can only ever be claimed once.
export async function attachCustomerUploads(tx: Prisma.TransactionClient, source: unknown, target: { orderId: string } | { customOrderRequestId: string }) {
  const ids = uploadIdsIn(source).slice(0, 50);
  if (ids.length === 0) return;
  await tx.customerUpload.updateMany({ where: { id: { in: ids }, verified: true, orderId: null, customOrderRequestId: null }, data: target });
}

export type CustomerFile = { id: string; fileName: string; mimeType: string; byteSize: number; url: string | null };

// Staff pages only. Links stop working after an hour, so private files never have a lasting address.
export async function customerFilesFor(where: { orderId: string } | { customOrderRequestId: string }): Promise<CustomerFile[]> {
  const uploads = await prisma.customerUpload.findMany({ where, orderBy: { createdAt: "asc" } });
  return Promise.all(uploads.map(async ({ id, fileName, mimeType, byteSize, path }) => ({ id, fileName, mimeType, byteSize, url: await createSignedReadUrl(path, CUSTOMER_BUCKET).catch(() => null) })));
}

const CLEANUP_BATCH = 200;
const MAX_BATCHES = 10;

// Removes files no order or quote claimed. Storage goes first, so a failed delete keeps its
// record and the next run retries it, rather than leaving a file nothing points to.
export async function removeAbandonedUploads(now = new Date()) {
  const { verifiedBefore, unverifiedBefore } = abandonedCutoffs(now);
  const unclaimed = { orderId: null, customOrderRequestId: null };
  let removed = 0;
  for (let batch = 0; batch < MAX_BATCHES; batch += 1) {
    const stale = await prisma.customerUpload.findMany({
      where: { ...unclaimed, OR: [{ verified: true, createdAt: { lt: verifiedBefore } }, { verified: false, createdAt: { lt: unverifiedBefore } }] },
      orderBy: { createdAt: "asc" },
      take: CLEANUP_BATCH,
      select: { id: true, path: true },
    });
    if (stale.length === 0) break;
    await removeObjects(stale.map(({ path }) => path), CUSTOMER_BUCKET);
    const { count } = await prisma.customerUpload.deleteMany({ where: { ...unclaimed, id: { in: stale.map(({ id }) => id) } } });
    removed += count;
    if (stale.length < CLEANUP_BATCH) break;
  }
  if (removed > 0) await prisma.auditLog.create({ data: { action: "customer_uploads.cleaned", entityType: "CustomerUpload", afterData: { removed } } });
  return removed;
}
