import { notFound } from "next/navigation";
import { AdminPageHeader, Panel, adminButtonClass, adminInputClass, adminLabelClass } from "@/components/admin/AdminUI";
import { AdminForm, SubmitButton } from "@/components/admin/AdminFormControls";
import { formatDateTime, formatStatus } from "@/lib/admin/format";
import { CONTACT_TRANSITIONS } from "@/lib/admin/workflows";
import { hasPermission, requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { updateContact } from "../../operations";

export default async function ContactDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const principal = await requirePermission("contacts.view");
  const contact = await prisma.contactSubmission.findUnique({ where: { id: (await params).id } });
  if (!contact) notFound();
  const canUpdate = hasPermission(principal, "contacts.update");
  const nextStatuses = CONTACT_TRANSITIONS[contact.status] ?? [contact.status];
  return (
    <div>
      <AdminPageHeader title={contact.subject} description={`From ${contact.firstName} ${contact.lastName} · ${formatDateTime(contact.createdAt)}`} status={contact.status} back={{ href: "/admin/contacts", label: "Contacts" }} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel title="Message" action={<a href={`mailto:${contact.email}`} className="press text-[13px] text-mauve-deep hover:underline">Reply by email</a>}>
          <p className="mb-3 text-sm text-ink-soft">{contact.email}</p>
          <p className="whitespace-pre-wrap text-sm leading-6">{contact.message}</p>
        </Panel>
        <Panel title="Workflow">
          {canUpdate ? (
            <AdminForm action={updateContact} className="space-y-4">
              <input type="hidden" name="id" value={contact.id} />
              <label className={adminLabelClass}>Status
                <select name="status" defaultValue={contact.status} className={`mt-1.5 ${adminInputClass}`}>
                  {nextStatuses.map((status) => <option key={status} value={status}>{formatStatus(status)}</option>)}
                </select>
              </label>
              <label className={adminLabelClass}>Internal notes
                <textarea name="adminNotes" defaultValue={contact.adminNotes ?? ""} rows={5} className={`mt-1.5 ${adminInputClass}`} />
              </label>
              <SubmitButton className={adminButtonClass}>Save contact</SubmitButton>
            </AdminForm>
          ) : <p className="text-sm text-ink-soft">You have read-only contact access.</p>}
        </Panel>
      </div>
    </div>
  );
}
