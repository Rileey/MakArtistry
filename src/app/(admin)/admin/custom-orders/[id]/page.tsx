import { notFound } from "next/navigation";
import { AdminPageHeader, DefinitionList, Panel, adminButtonClass, adminInputClass, adminLabelClass } from "@/components/admin/AdminUI";
import { AdminForm, SubmitButton } from "@/components/admin/AdminFormControls";
import { CustomerFiles } from "@/components/admin/CustomerFiles";
import { LinkedText } from "@/components/admin/LinkedText";
import { formatDateTime, formatStatus } from "@/lib/admin/format";
import { CUSTOM_ORDER_TRANSITIONS } from "@/lib/admin/workflows";
import { hasPermission, requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { customerFilesFor } from "@/lib/repositories/customer-uploads";
import { readBrief } from "@/lib/custom-order";
import { stripUploadTokens, uploadIdsIn } from "@/lib/customer-uploads";
import { updateCustomOrder } from "../../operations";

export default async function CustomOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const principal = await requirePermission("custom_orders.view");
  const [request, staff] = await Promise.all([prisma.customOrderRequest.findUnique({ where: { id: (await params).id }, include: { assignedTo: { select: { id: true, name: true, email: true } } } }), prisma.user.findMany({ where: { userType: "STAFF", status: "ACTIVE" }, orderBy: { name: "asc" }, select: { id: true, name: true, email: true } })]);
  if (!request) notFound();
  const canUpdate = hasPermission(principal, "custom_orders.update");
  const files = await customerFilesFor({ customOrderRequestId: request.id });
  const brief = readBrief(request.items);
  const nextStatuses = CUSTOM_ORDER_TRANSITIONS[request.status] ?? [request.status];
  return (
    <div>
      <AdminPageHeader title={request.requestNumber} description={`Received ${formatDateTime(request.createdAt)}`} status={request.status} back={{ href: "/admin/custom-orders", label: "Custom orders" }} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Panel title="Brief">
            <p className="whitespace-pre-wrap text-sm leading-6"><LinkedText text={request.message} /></p>
          </Panel>
          <CustomerFiles files={files} />
          {brief.length > 0 ? brief.map((item) => {
            const file = item.referenceFile ? files.find(({ id }) => id === uploadIdsIn(item.referenceFile)[0]) : undefined;
            return (
              <Panel key={item.product} title={item.product}>
                <DefinitionList rows={[
                  { label: "Has a design", value: item.hasDesign },
                  { label: "Quantity", value: item.quantityRange },
                  { label: "Reference", value: item.referenceLink
                    ? <a href={item.referenceLink} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-mauve-deep hover:underline">{item.referenceLink}</a>
                    : item.referenceFile
                      ? (file?.url ? <a href={file.url} target="_blank" rel="noopener noreferrer" className="text-mauve-deep hover:underline">{file.fileName}</a> : stripUploadTokens(item.referenceFile))
                      : "None" },
                  { label: "Anything else", value: item.notes ? <span className="whitespace-pre-wrap">{item.notes}</span> : "Nothing added" },
                ]} />
              </Panel>
            );
          }) : (
            <Panel title="Details">
              <DefinitionList rows={[
                { label: "Product", value: request.productType },
                { label: "Quantity", value: request.quantityRange },
                { label: "Has a design", value: request.hasDesign },
              ]} />
            </Panel>
          )}
        </div>
        <div className="space-y-6">
          <Panel title="Customer">
            <div className="text-sm leading-6">
              <p className="font-medium">{request.firstName} {request.lastName}</p>
              {request.companyName && <p className="text-ink-soft">{request.companyName}</p>}
              <a href={`mailto:${request.email}`} className="text-mauve-deep hover:underline">{request.email}</a>
            </div>
          </Panel>
          <Panel title="Workflow">
            {canUpdate ? (
              <AdminForm action={updateCustomOrder} className="space-y-4">
                <input type="hidden" name="id" value={request.id} />
                <label className={adminLabelClass}>Status
                  <select name="status" defaultValue={request.status} className={`mt-1.5 ${adminInputClass}`}>
                    {nextStatuses.map((status) => <option key={status} value={status}>{formatStatus(status)}</option>)}
                  </select>
                </label>
                <label className={adminLabelClass}>Assigned to
                  <select name="assignedToId" defaultValue={request.assignedToId ?? ""} className={`mt-1.5 ${adminInputClass}`}>
                    <option value="">Unassigned</option>
                    {staff.map((user) => <option key={user.id} value={user.id}>{user.name ?? user.email}</option>)}
                  </select>
                </label>
                <label className={adminLabelClass}>Internal notes
                  <textarea name="adminNotes" defaultValue={request.adminNotes ?? ""} rows={4} className={`mt-1.5 ${adminInputClass}`} />
                </label>
                <SubmitButton className={adminButtonClass}>Save request</SubmitButton>
              </AdminForm>
            ) : <p className="text-sm text-ink-soft">You have read-only custom-order access.</p>}
          </Panel>
        </div>
      </div>
    </div>
  );
}
