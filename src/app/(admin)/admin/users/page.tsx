import { Users } from "lucide-react";
import { AdminPageHeader, EmptyState, Panel, StatusPill, adminButtonClass, adminInputClass, adminLabelClass, adminPanelClass, adminSecondaryButtonClass } from "@/components/admin/AdminUI";
import { AdminForm, SubmitButton } from "@/components/admin/AdminFormControls";
import { formatDate, formatDateTime, initials } from "@/lib/admin/format";
import { hasPermission, requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { inviteStaff, updateStaff } from "./actions";

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ invite?: string }> }) {
  const principal = await requirePermission("users.view");
  const inviteUrl = (await searchParams).invite;
  const [staff, roles, invites] = await Promise.all([
    prisma.user.findMany({ where: { userType: "STAFF" }, orderBy: { createdAt: "desc" }, include: { roles: { include: { role: true } } } }),
    prisma.role.findMany({ where: { key: { not: "USER" } }, orderBy: { name: "asc" } }),
    prisma.staffInvite.findMany({ where: { acceptedAt: null, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" }, take: 10, include: { role: true } }),
  ]);
  const canInvite = hasPermission(principal, "users.invite");
  const canUpdate = hasPermission(principal, "users.update");
  const assignableRoles = roles.filter((role) => principal.roleKeys.includes("OWNER") || role.key !== "OWNER");
  return (
    <div>
      <AdminPageHeader title="Staff" description="Staff join by invitation only. Public sign-up always creates a customer account." />
      {inviteUrl && (
        <div role="status" className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="text-sm font-medium text-emerald-900">Invitation created</p>
          <p className="mt-0.5 text-[13px] text-emerald-800">Copy this single-use link and send it securely. It expires in 48 hours.</p>
          <input readOnly value={inviteUrl} aria-label="Invitation link" className={`mt-3 ${adminInputClass}`} />
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <section className={adminPanelClass}>
          {staff.length ? (
            <ul className="divide-y divide-line">
              {staff.map((user) => (
                <li key={user.id} className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-mauve-pale text-xs font-semibold text-mauve-deep">{initials(user.name, user.email)}</span>
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate text-sm font-medium">{user.name ?? "Unnamed staff member"}</h2>
                      <p className="truncate text-[13px] text-ink-soft">{user.email}</p>
                    </div>
                    <StatusPill status={user.status} />
                  </div>
                  <div className="mt-3 flex flex-col gap-3 pl-12 xl:flex-row xl:items-center">
                    <p className="text-[13px] text-ink-soft xl:w-56 xl:shrink-0">Joined {formatDate(user.createdAt)}{user.emailVerified ? "" : " · Email unverified"}</p>
                    {canUpdate && (
                      <AdminForm action={updateStaff} className="grid flex-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
                        <input type="hidden" name="userId" value={user.id} />
                        <select name="roleId" aria-label={`Role for ${user.name ?? user.email}`} defaultValue={user.roles[0]?.roleId} className={adminInputClass}>
                          {assignableRoles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
                        </select>
                        <select name="status" aria-label={`Status for ${user.name ?? user.email}`} defaultValue={user.status} className={adminInputClass}>
                          <option value="ACTIVE">Active</option>
                          <option value="SUSPENDED">Suspended</option>
                        </select>
                        <SubmitButton className={adminSecondaryButtonClass}>Save</SubmitButton>
                      </AdminForm>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : <EmptyState icon={Users} title="No staff yet" description="Run the owner bootstrap seed first." />}
        </section>
        <aside className="space-y-6">
          {canInvite && (
            <Panel title="Invite staff">
              <AdminForm action={inviteStaff} className="space-y-4">
                <label className={adminLabelClass}>Email<input name="email" type="email" required className={`mt-1.5 ${adminInputClass}`} /></label>
                <label className={adminLabelClass}>Role
                  <select name="roleId" required className={`mt-1.5 ${adminInputClass}`}>
                    {assignableRoles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
                  </select>
                </label>
                <SubmitButton className={adminButtonClass} pendingLabel="Creating…">Create invitation</SubmitButton>
              </AdminForm>
            </Panel>
          )}
          <Panel title="Open invitations">
            {invites.length ? (
              <ul className="space-y-3">
                {invites.map((invite) => (
                  <li key={invite.id}>
                    <p className="truncate text-sm font-medium">{invite.email}</p>
                    <p className="text-[13px] text-ink-soft">{invite.role.name} · expires {formatDateTime(invite.expiresAt)}</p>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-ink-soft">No open invitations.</p>}
          </Panel>
        </aside>
      </div>
    </div>
  );
}
