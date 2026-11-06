import bcrypt from "bcryptjs";
import { PrismaClient, UserStatus, UserType } from "@prisma/client";
import {
  DEFAULT_ROLE_PERMISSIONS,
  PERMISSION_DESCRIPTIONS,
  PERMISSIONS,
  SYSTEM_ROLE_KEYS,
} from "../src/lib/auth/permissions";
import { shopCategories } from "../src/lib/data/products";
import { hardcodedBlogCategories } from "../src/lib/data/blog";
import { slugify } from "../src/lib/slug";

const prisma = new PrismaClient();

const ROLE_METADATA = {
  OWNER: { name: "Owner", description: "Full control of the Mak Artistry administration." },
  ADMIN: { name: "Administrator", description: "Broad operational and content administration." },
  STORE_MANAGER: { name: "Store manager", description: "Catalogue, order, and custom-order operations." },
  EDITOR: { name: "Editor", description: "Blog, media, and editable site content." },
  USER: { name: "Customer", description: "Public customer account with no admin access." },
} as const;

async function seedAuthorization() {
  for (const key of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { key },
      create: { key, description: PERMISSION_DESCRIPTIONS[key], isSystem: true },
      update: { description: PERMISSION_DESCRIPTIONS[key], isSystem: true },
    });
  }

  for (const key of SYSTEM_ROLE_KEYS) {
    const metadata = ROLE_METADATA[key];
    const role = await prisma.role.upsert({
      where: { key },
      create: { key, ...metadata, isSystem: true },
      update: { ...metadata, isSystem: true },
    });
    const permissionRows = await prisma.permission.findMany({
      where: { key: { in: [...DEFAULT_ROLE_PERMISSIONS[key]] } },
      select: { id: true },
    });
    await prisma.$transaction([
      prisma.rolePermission.deleteMany({ where: { roleId: role.id } }),
      prisma.rolePermission.createMany({
        data: permissionRows.map(({ id }) => ({ roleId: role.id, permissionId: id })),
        skipDuplicates: true,
      }),
    ]);
  }
}

async function seedContentTaxonomy() {
  for (const [sortOrder, category] of shopCategories.entries()) {
    await prisma.productCategory.upsert({
      where: { slug: category.slug },
      create: { slug: category.slug, name: category.name, tabs: category.tabs, variant: category.variant, sortOrder },
      update: { name: category.name, tabs: category.tabs, variant: category.variant },
    });
  }
  await prisma.productCategory.upsert({
    where: { slug: "digital-design" },
    create: { slug: "digital-design", name: "Digital Design", tabs: ["All"], variant: "editorial", status: "ARCHIVED", sortOrder: shopCategories.length },
    update: {},
  });
  for (const [sortOrder, name] of hardcodedBlogCategories.slice(1).entries()) {
    const slug = slugify(name);
    await prisma.blogCategory.upsert({ where: { slug }, create: { slug, name, sortOrder }, update: { name } });
  }
}

async function bootstrapOwner() {
  const email = process.env.ADMIN_OWNER_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_OWNER_PASSWORD;
  if (!email && !password) {
    console.log("Owner bootstrap skipped: ADMIN_OWNER_EMAIL and ADMIN_OWNER_PASSWORD are not set.");
    return;
  }
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) throw new Error("ADMIN_OWNER_EMAIL must be valid.");
  if (!password || password.length < 14 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    throw new Error("ADMIN_OWNER_PASSWORD must be at least 14 characters with upper/lowercase letters and a number.");
  }

  const ownerRole = await prisma.role.findUniqueOrThrow({ where: { key: "OWNER" } });
  const passwordHash = await bcrypt.hash(password, 12);
  const owner = await prisma.user.upsert({
    where: { email },
    create: {
      email,
      name: "Mak Artistry Owner",
      passwordHash,
      emailVerified: new Date(),
      userType: UserType.STAFF,
      status: UserStatus.ACTIVE,
    },
    update: {
      passwordHash,
      emailVerified: new Date(),
      userType: UserType.STAFF,
      status: UserStatus.ACTIVE,
    },
  });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: owner.id, roleId: ownerRole.id } },
    create: { userId: owner.id, roleId: ownerRole.id },
    update: {},
  });
  console.log(`Owner bootstrap complete for ${email}. Remove ADMIN_OWNER_PASSWORD after first use.`);
}

async function main() {
  await seedAuthorization();
  await seedContentTaxonomy();
  await bootstrapOwner();
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
