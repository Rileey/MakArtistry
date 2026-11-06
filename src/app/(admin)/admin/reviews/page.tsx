import { MessageSquareText } from "lucide-react";
import Link from "next/link";
import { AdminPageHeader, EmptyState, ListFilters, StatusPill, adminButtonClass, adminDangerButtonClass, adminPanelClass, adminSecondaryButtonClass } from "@/components/admin/AdminUI";
import { ConfirmButton, SubmitButton } from "@/components/admin/AdminFormControls";
import { formatDateTime } from "@/lib/admin/format";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { deleteReview, moderateReview } from "./actions";

const STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const;

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  await requirePermission("products.update");
  const query = await searchParams;
  const q = query.q?.trim() ?? "";
  const status = STATUSES.find((value) => value === query.status);
  const where = { ...(status ? { status } : {}), ...(q ? { OR: [{ authorName: { contains: q, mode: "insensitive" as const } }, { email: { contains: q, mode: "insensitive" as const } }, { body: { contains: q, mode: "insensitive" as const } }, { product: { title: { contains: q, mode: "insensitive" as const } } }] } : {}) };
  const reviews = await prisma.productReview.findMany({ where, orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 50, include: { product: { select: { title: true, slug: true } } } });
  return (
    <div>
      <AdminPageHeader title="Reviews" description="Customer reviews appear on the site once you approve them." />
      <ListFilters basePath="/admin/reviews" q={q} placeholder="Search reviews" status={status} statuses={STATUSES} />
      {reviews.length ? (
        <ul className="space-y-3">
          {reviews.map((review) => (
            <li key={review.id} className={`${adminPanelClass} p-5`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[15px] text-star" role="img" aria-label={`${review.rating} out of 5 stars`}>{"★".repeat(review.rating)}<span className="text-line-strong">{"★".repeat(5 - review.rating)}</span></p>
                  {review.title && <h2 className="mt-1 text-sm font-semibold">{review.title}</h2>}
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6">{review.body}</p>
                  <p className="mt-2 text-[13px] text-ink-soft">
                    {review.authorName} · {review.email}{review.verifiedPurchase ? " · Verified purchase" : ""} · {formatDateTime(review.createdAt)}
                  </p>
                  <Link href={`/shop/${review.product.slug}`} target="_blank" className="press text-[13px] text-mauve-deep hover:underline">{review.product.title}</Link>
                </div>
                <StatusPill status={review.status} />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {review.status !== "APPROVED" && <form action={moderateReview}><input type="hidden" name="id" value={review.id} /><SubmitButton name="status" value="APPROVED" pendingLabel="Approving…" savedLabel="Approved" className={adminButtonClass}>Approve</SubmitButton></form>}
                {review.status !== "REJECTED" && <form action={moderateReview}><input type="hidden" name="id" value={review.id} /><SubmitButton name="status" value="REJECTED" pendingLabel="Rejecting…" savedLabel="Rejected" className={adminSecondaryButtonClass}>Reject</SubmitButton></form>}
                <form action={deleteReview} className="ml-auto"><input type="hidden" name="id" value={review.id} /><ConfirmButton confirmTitle="Delete this review?" confirmText="This permanently removes the review, including from the product page. You can’t undo this." className={adminDangerButtonClass}>Delete</ConfirmButton></form>
              </div>
            </li>
          ))}
        </ul>
      ) : <div className={adminPanelClass}><EmptyState icon={MessageSquareText} title="No reviews here" description="New reviews wait here until you approve them." /></div>}
    </div>
  );
}
