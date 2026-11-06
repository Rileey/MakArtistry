import { ChevronDown } from "lucide-react";
import { AdminPageHeader, adminButtonClass, adminPanelClass } from "@/components/admin/AdminUI";
import { SubmitButton } from "@/components/admin/AdminFormControls";
import { requirePermission } from "@/lib/auth/dal";
import { PERMISSION_DESCRIPTIONS, PERMISSIONS, type PermissionKey } from "@/lib/auth/permissions";
import { prisma } from "@/lib/db";
import { updateRolePermissions } from "./actions";

const AREAS: { label: string; prefixes: string[] }[] = [
  { label: "Sales", prefixes: ["dashboard", "orders", "custom_orders", "contacts"] },
  { label: "Catalogue", prefixes: ["products", "categories"] },
  { label: "Content", prefixes: ["blog", "media", "site_content"] },
  { label: "Team", prefixes: ["users", "roles", "audit_log"] },
];

const permissionsIn = (prefixes: string[]): PermissionKey[] => PERMISSIONS.filter((key) => prefixes.includes(key.split(".")[0]));

export default async function RolesPage() {
  await requirePermission("roles.manage");
  const roles = await prisma.role.findMany({ orderBy: { name: "asc" }, include: { permissions: { include: { permission: true } }, _count: { select: { users: true } } } });
  return (
    <div>
      <AdminPageHeader title="Roles" description="What each role can do. Changes apply on the next action a staff member takes." />
      <div className="space-y-3">
        {roles.map((role) => {
          const assigned = new Set(role.permissions.map(({ permission }) => permission.key));
          const fixed = role.key === "OWNER" || role.key === "USER";
          return (
            <details key={role.id} className={`admin-disclosure ${adminPanelClass}`}>
              <summary className="flex items-center justify-between gap-4 px-5 py-4">
                <span className="min-w-0">
                  <span className="block text-[15px] font-semibold">{role.name}</span>
                  <span className="block text-[13px] text-ink-soft">{role.description}</span>
                </span>
                <span className="flex shrink-0 items-center gap-3 text-[13px] text-ink-soft">
                  <span className="hidden tabular-nums sm:inline">{assigned.size} of {PERMISSIONS.length} permissions · {role._count.users} {role._count.users === 1 ? "person" : "people"}</span>
                  {fixed && <span className="rounded-full bg-canvas-soft px-2 py-0.5 text-xs">Fixed</span>}
                  <ChevronDown className="admin-chevron size-4" aria-hidden="true" />
                </span>
              </summary>
              <form action={updateRolePermissions} className="border-t border-line p-5">
                <input type="hidden" name="roleId" value={role.id} />
                <div className="grid gap-6 md:grid-cols-2">
                  {AREAS.map(({ label, prefixes }) => (
                    <fieldset key={label}>
                      <legend className="mb-2 text-[13px] font-semibold">{label}</legend>
                      <div className="space-y-1.5">
                        {permissionsIn(prefixes).map((key) => (
                          <label key={key} className="flex items-start gap-2.5 text-sm">
                            <input type="checkbox" name="permissions" value={key} defaultChecked={assigned.has(key)} disabled={fixed} className="mt-0.5" />
                            <span className={fixed ? "text-ink-soft" : ""}>{PERMISSION_DESCRIPTIONS[key]}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  ))}
                </div>
                {!fixed && <SubmitButton className={`mt-5 ${adminButtonClass}`}>Save {role.name}</SubmitButton>}
              </form>
            </details>
          );
        })}
      </div>
    </div>
  );
}
