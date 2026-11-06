import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import type { PermissionKey } from "@/lib/auth/permissions";

export interface StaffPrincipal {
  id: string;
  name: string | null;
  email: string;
  roleKeys: string[];
  permissions: PermissionKey[];
  mfaEnabled: boolean;
}

export const requireSession = cache(async () => {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return session;
});

export const getStaffPrincipal = cache(async (): Promise<StaffPrincipal | null> => {
  const session = await auth();
  if (!session?.user?.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      userType: true,
      status: true,
      emailVerified: true,
      mfaEnabled: true,
      roles: {
        select: {
          role: {
            select: {
              key: true,
              permissions: { select: { permission: { select: { key: true } } } },
            },
          },
        },
      },
    },
  });

  if (
    !user ||
    user.userType !== "STAFF" ||
    user.status !== "ACTIVE" ||
    !user.emailVerified
  ) {
    return null;
  }

  const roleKeys = user.roles.map(({ role }) => role.key);
  const permissions = [
    ...new Set(user.roles.flatMap(({ role }) => role.permissions.map(({ permission }) => permission.key))),
  ] as PermissionKey[];

  return { id: user.id, name: user.name, email: user.email, roleKeys, permissions, mfaEnabled: user.mfaEnabled };
});

export async function requireAdminAccess(): Promise<StaffPrincipal> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const principal = await getStaffPrincipal();
  if (!principal || principal.permissions.length === 0) notFound();
  if (principal.roleKeys.includes("OWNER") && !principal.mfaEnabled) redirect("/staff/mfa");
  return principal;
}

export async function requirePermission(permission: PermissionKey): Promise<StaffPrincipal> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const principal = await getStaffPrincipal();
  if (!principal?.permissions.includes(permission)) notFound();
  if (principal.roleKeys.includes("OWNER") && !principal.mfaEnabled) redirect("/staff/mfa");
  return principal;
}

export function hasPermission(principal: StaffPrincipal, permission: PermissionKey) {
  return principal.permissions.includes(permission);
}
