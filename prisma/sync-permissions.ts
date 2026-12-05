import { PrismaClient } from "@prisma/client";
import { DEFAULT_ROLE_PERMISSIONS, PERMISSIONS, PERMISSION_DESCRIPTIONS, SYSTEM_ROLE_KEYS } from "../src/lib/auth/permissions";

// Adds permissions that exist in the code but not yet in the database, and grants each new one to
// the system roles that are meant to have it. Purely additive: it never removes a permission and
// never touches a grant that is already there, so any change made in Admin → Roles survives.
//
// The full seed rebuilds every role from scratch, which is right for a fresh database and wrong for
// a live one. This is the script to run after adding a permission key.

const prisma = new PrismaClient();

async function main() {
  const existing = new Set((await prisma.permission.findMany({ select: { key: true } })).map(({ key }) => key));
  const missing = PERMISSIONS.filter((key) => !existing.has(key));

  if (missing.length === 0) {
    console.log("Every permission in the code already exists in the database.");
  } else {
    for (const key of missing) {
      await prisma.permission.create({ data: { key, description: PERMISSION_DESCRIPTIONS[key], isSystem: true } });
      console.log(`Added permission ${key}`);
    }
  }

  for (const roleKey of SYSTEM_ROLE_KEYS) {
    const wanted = DEFAULT_ROLE_PERMISSIONS[roleKey].filter((key) => missing.includes(key));
    if (wanted.length === 0) continue;
    const role = await prisma.role.findUnique({ where: { key: roleKey }, select: { id: true } });
    if (!role) continue;
    const rows = await prisma.permission.findMany({ where: { key: { in: [...wanted] } }, select: { id: true } });
    const { count } = await prisma.rolePermission.createMany({
      data: rows.map(({ id }) => ({ roleId: role.id, permissionId: id })),
      skipDuplicates: true,
    });
    if (count > 0) console.log(`Granted ${wanted.join(", ")} to ${roleKey}`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
