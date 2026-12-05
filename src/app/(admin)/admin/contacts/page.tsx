import Link from "next/link";
import { Inbox } from "lucide-react";
import { AdminPageHeader, DataTable, DataTableHead, EmptyState, ListFilters, StatusPill, UnreadDot, adminPanelClass, tableCellClass, tableRowClass, tableRowLinkClass } from "@/components/admin/AdminUI";
import { formatDateTime } from "@/lib/admin/format";
import { CONTACT_STATUSES } from "@/lib/admin/workflows";
import { requirePermission } from "@/lib/auth/dal";
import { contactReferenceSchema } from "@/lib/contact";
import { prisma } from "@/lib/db";

const about = (reference: unknown) => contactReferenceSchema.safeParse(reference).data;

export default async function ContactsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  await requirePermission("contacts.view");
  const query = await searchParams;
  const q = query.q?.trim() ?? "";
  const status = CONTACT_STATUSES.includes(query.status as (typeof CONTACT_STATUSES)[number]) ? query.status : undefined;
  const where = { ...(status ? { status } : {}), ...(q ? { OR: [{ email: { contains: q, mode: "insensitive" as const } }, { subject: { contains: q, mode: "insensitive" as const } }, { firstName: { contains: q, mode: "insensitive" as const } }, { lastName: { contains: q, mode: "insensitive" as const } }] } : {}) };
  const contacts = await prisma.contactSubmission.findMany({ where, orderBy: { createdAt: "desc" }, take: 50 });
  return (
    <div>
      <AdminPageHeader title="Contacts" description="Enquiries sent through the public contact form." />
      <ListFilters basePath="/admin/contacts" q={q} placeholder="Search enquiries" status={status} statuses={CONTACT_STATUSES} />
      <div className={adminPanelClass}>
        {contacts.length ? (
          <DataTable>
            <DataTableHead columns={[{ label: "From" }, { label: "Subject", className: "hidden sm:table-cell" }, { label: "Status" }, { label: "Received", className: "hidden lg:table-cell" }]} />
            <tbody>
              {contacts.map((contact) => (
                <tr key={contact.id} className={tableRowClass}>
                  <td className={tableCellClass}>
                    <Link href={`/admin/contacts/${contact.id}`} className={tableRowLinkClass}>{contact.firstName} {contact.lastName}</Link>
                    {!contact.isRead && <UnreadDot />}
                    <span className="block text-[13px] text-ink-soft">{contact.email}</span>
                  </td>
                  <td className={`${tableCellClass} hidden sm:table-cell`}>
                    {contact.subject}
                    {about(contact.reference) && <span className="block truncate text-[13px] text-ink-soft">About {about(contact.reference)?.title}</span>}
                  </td>
                  <td className={tableCellClass}><StatusPill status={contact.status} /></td>
                  <td className={`${tableCellClass} hidden whitespace-nowrap text-ink-soft lg:table-cell`}>{formatDateTime(contact.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        ) : <EmptyState icon={Inbox} title="No enquiries match" description="Try a different status or search." />}
      </div>
    </div>
  );
}
