// Media URLs are stored absolute, so moving to another Supabase project leaves the old
// project's hostname in the data: MediaAsset.url and .secureUrl, and anywhere an editor
// dropped a photo (ContentItem.data, Product.fields, Product.options, BlogPost.body,
// HomeHeroSlide, PageHeader, User.image, the audit trail). This finds every text or JSON
// column in the public schema that still holds the old host and swaps it for the new one.
//
//   tsx --env-file=.env.migration prisma/rewrite-storage-host.ts --dry-run
//   tsx --env-file=.env.migration prisma/rewrite-storage-host.ts
//
// DATABASE_URL must point at the NEW project. Needs OLD_SUPABASE_URL and NEW_SUPABASE_URL.
// Run it after the dump is restored and after the objects are copied: the rows are already
// correct for the old project, and nothing but the hostname changes.

import { PrismaClient } from "@prisma/client";

const host = (value: string | undefined, name: string) => {
  if (!value) throw new Error(`Set ${name}.`);
  return new URL(value).host;
};

const from = host(process.env.OLD_SUPABASE_URL, "OLD_SUPABASE_URL");
const to = host(process.env.NEW_SUPABASE_URL, "NEW_SUPABASE_URL");
const dryRun = process.argv.includes("--dry-run");

const prisma = new PrismaClient();

async function main() {
  if (from === to) throw new Error("OLD_SUPABASE_URL and NEW_SUPABASE_URL name the same project.");
  const columns = await prisma.$queryRawUnsafe<{ table_name: string; column_name: string; data_type: string }[]>(
    `select table_name, column_name, data_type from information_schema.columns
     where table_schema = 'public' and data_type in ('text', 'character varying', 'json', 'jsonb')
     order by table_name, column_name`,
  );

  let changed = 0;
  for (const { table_name: table, column_name: column, data_type: type } of columns) {
    const quoted = `"${table}"."${column}"`;
    const [{ n }] = await prisma.$queryRawUnsafe<{ n: number }[]>(
      `select count(*)::int as n from "${table}" where "${column}"::text like $1`,
      `%${from}%`,
    );
    if (n === 0) continue;
    console.log(`${dryRun ? "would update" : "updating"} ${quoted}: ${n} row${n === 1 ? "" : "s"}`);
    changed += n;
    if (dryRun) continue;
    // A json column has to go back through its own type, so the value stays json and not text.
    const cast = type === "json" || type === "jsonb" ? `::${type}` : "";
    await prisma.$executeRawUnsafe(
      `update "${table}" set "${column}" = replace("${column}"::text, $1, $2)${cast} where "${column}"::text like $3`,
      from,
      to,
      `%${from}%`,
    );
  }

  console.log(changed === 0 ? `Nothing holds ${from}.` : `${dryRun ? "Would rewrite" : "Rewrote"} ${changed} rows: ${from} -> ${to}.`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
