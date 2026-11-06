"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requestAuditMetadata } from "@/lib/audit";
import { requirePermission } from "@/lib/auth/dal";
import { isPermissionKey } from "@/lib/auth/permissions";
import { prisma } from "@/lib/db";

export async function updateRolePermissions(formData: FormData) {
  const principal = await requirePermission("roles.manage");
  const roleId = z.string().cuid().parse(formData.get("roleId"));
  const keys = formData.getAll("permissions").map(String);
  if (!keys.every(isPermissionKey)) throw new Error("Unknown permission key.");
  const role = await prisma.role.findUniqueOrThrow({ where: { id: roleId }, include: { permissions: { include: { permission: true } } } });
  if (role.key === "OWNER" || role.key === "USER") throw new Error("Owner and customer permissions are fixed security boundaries.");
  const permissionRows = await prisma.permission.findMany({ where: { key: { in: keys } } });
  const metadata = await requestAuditMetadata();
  await prisma.$transaction(async (tx) => {
    await tx.rolePermission.deleteMany({ where: { roleId } });
    if (permissionRows.length) await tx.rolePermission.createMany({ data: permissionRows.map(({ id }) => ({ roleId, permissionId: id })) });
    await tx.auditLog.create({ data: { actorId: principal.id, action: "role.permissions_updated", entityType: "Role", entityId: role.id, beforeData: { key: role.key, permissions: role.permissions.map(({ permission }) => permission.key) }, afterData: { key: role.key, permissions: keys }, ...metadata } });
  });
  revalidatePath("/admin/roles");
}
