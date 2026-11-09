import Image from "next/image";
import { notFound } from "next/navigation";
import { AdminPageHeader, DefinitionList, Panel, adminButtonClass, adminInputClass, adminLabelClass } from "@/components/admin/AdminUI";
import { AdminForm, SubmitButton } from "@/components/admin/AdminFormControls";
import { CustomerFiles } from "@/components/admin/CustomerFiles";
import { ColourCodes } from "@/components/admin/ColourCodes";
import { LinkedText } from "@/components/admin/LinkedText";
import { formatDateTime, formatNaira, formatStatus, parseCustomization } from "@/lib/admin/format";
import { ORDER_TRANSITIONS } from "@/lib/admin/workflows";
import { hasPermission, requirePermission } from "@/lib/auth/dal";
import { isColourList } from "@/lib/colours";
import { prisma } from "@/lib/db";
import { customerFilesFor } from "@/lib/repositories/customer-uploads";
import { updateOrder } from "../../operations";

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const principal = await requirePermission("orders.view");
  const order = await prisma.order.findUnique({ where: { id: (await params).id }, include: { items: true } });
  if (!order) notFound();
  const canUpdate = hasPermission(principal, "orders.update");
  const files = await customerFilesFor({ orderId: order.id });
  const nextStatuses = ORDER_TRANSITIONS[order.status] ?? [order.status];
  return (
    <div>
      <AdminPageHeader title={order.orderNumber} description={`Received ${formatDateTime(order.createdAt)}`} status={order.status} back={{ href: "/admin/orders", label: "Orders" }} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel title="Items">
          <ul className="divide-y divide-line">
            {order.items.map((item) => {
              const choices = parseCustomization(item.customization);
              return (
                <li key={item.id} className="flex gap-4 py-4 first:pt-0">
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-canvas-soft">
                    {item.imageUrl && <Image src={item.imageUrl} alt="" fill sizes="56px" className="object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-4 text-sm">
                      <h3 className="font-medium">{item.productTitle}</h3>
                      <p className="font-medium tabular-nums">{formatNaira(item.lineTotal)}</p>
                    </div>
                    <p className="text-[13px] text-ink-soft">{item.quantity} × {formatNaira(item.unitPrice)}</p>
                    {choices.length > 0 && (
                      <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
                        {choices.map(({ label, value }) => <div key={label} className="flex gap-1.5"><dt className="text-ink-soft">{label}</dt><dd className="min-w-0">{isColourList(value) ? <ColourCodes value={value} /> : <LinkedText text={value} />}</dd></div>)}
                      </dl>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="mt-1 border-t border-line pt-4">
            <DefinitionList rows={[
              { label: "Subtotal", value: <span className="tabular-nums">{formatNaira(order.subtotal)}</span> },
              { label: "Shipping", value: <span className="tabular-nums">{formatNaira(order.shipping)}</span> },
              { label: "Total", value: <span className="font-semibold tabular-nums">{formatNaira(order.total)}</span> },
            ]} />
          </div>
        </Panel>
        <div className="space-y-6">
          <CustomerFiles files={files} />
          <Panel title="Customer">
            <address className="text-sm not-italic leading-6">
              <p className="font-medium">{order.firstName} {order.lastName}</p>
              <a href={`mailto:${order.email}`} className="block text-mauve-deep hover:underline">{order.email}</a>
              <a href={`tel:${order.phone}`} className="block text-mauve-deep hover:underline">{order.phone}</a>
              <p className="mt-2 text-ink-soft">{order.address}<br />{order.city}, {order.state}</p>
            </address>
          </Panel>
          <Panel title="Fulfilment">
            {canUpdate ? (
              <AdminForm action={updateOrder} className="space-y-4">
                <input type="hidden" name="id" value={order.id} />
                <label className={adminLabelClass}>Status
                  <select name="status" defaultValue={order.status} className={`mt-1.5 ${adminInputClass}`}>
                    {nextStatuses.map((status) => <option key={status} value={status}>{formatStatus(status)}</option>)}
                  </select>
                </label>
                <label className={adminLabelClass}>Internal notes
                  <textarea name="adminNotes" defaultValue={order.adminNotes ?? ""} rows={4} className={`mt-1.5 ${adminInputClass}`} />
                </label>
                <SubmitButton className={adminButtonClass}>Save order</SubmitButton>
              </AdminForm>
            ) : <p className="text-sm text-ink-soft">You have read-only order access.</p>}
          </Panel>
        </div>
      </div>
    </div>
  );
}
