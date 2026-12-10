import bcrypt from "bcryptjs";
import { PrismaClient, UserStatus, UserType } from "@prisma/client";

/**
 * Creates (or promotes) one staff account and gives it the Owner role.
 *
 * This is the owner bootstrap from seed.ts on its own. The full seed also rewrites every product
 * and blog category from the hardcoded fallback lists, which would undo catalogue edits made in
 * the admin, so it is not safe to run against a live database just to add a person.
 *
 *   ADMIN_OWNER_EMAIL=… ADMIN_OWNER_PASSWORD=… npx tsx --env-file=.env prisma/create-owner.ts
 *
 * Re-running it is safe: an existing account is promoted and its password reset, rather than
 * failing on the unique email.
 */
const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_OWNER_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_OWNER_PASSWORD;
  const name = process.env.ADMIN_OWNER_NAME?.trim() || "Mak Artistry Owner";

  if (!email || !/^\S+@\S+\.\S+$/.test(email)) throw new Error("ADMIN_OWNER_EMAIL must be a valid address.");
  if (!password || password.length < 14 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    throw new Error("ADMIN_OWNER_PASSWORD must be at least 14 characters with upper/lowercase letters and a number.");
  }

  const ownerRole = await prisma.role.findUnique({ where: { key: "OWNER" } });
  if (!ownerRole) throw new Error("The OWNER role is missing. Run `npm run db:permissions` first.");

  const passwordHash = await bcrypt.hash(password, 12);
  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });

  const owner = await prisma.user.upsert({
    where: { email },
    // Staff sign-in refuses an unverified address, and there is nobody to approve this one, so the
    // account is marked verified at the moment it is created by hand.
    create: { email, name, passwordHash, emailVerified: new Date(), userType: UserType.STAFF, status: UserStatus.ACTIVE },
    update: {
      passwordHash,
      emailVerified: new Date(),
      userType: UserType.STAFF,
      status: UserStatus.ACTIVE,
      failedLoginAttempts: 0,
      lockedUntil: null,
    },
  });

  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: owner.id, roleId: ownerRole.id } },
    create: { userId: owner.id, roleId: ownerRole.id },
    update: {},
  });

  const roles = await prisma.userRole.findMany({ where: { userId: owner.id }, select: { role: { select: { key: true } } } });
  console.log(`${existing ? "Promoted" : "Created"} ${email} — ${owner.userType}/${owner.status}, roles: ${roles.map((r) => r.role.key).join(", ")}`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
