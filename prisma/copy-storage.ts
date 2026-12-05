// Copies every storage object from one Supabase project to another, bucket by bucket.
// Reads nothing but the old project; writes only to the new one. Safe to run more than once:
// an object that already exists in the destination with the same size is left alone.
//
//   tsx --env-file=.env.migration prisma/copy-storage.ts
//
// Needs OLD_SUPABASE_URL, OLD_SUPABASE_SERVICE_ROLE_KEY, NEW_SUPABASE_URL,
// NEW_SUPABASE_SERVICE_ROLE_KEY. Run prisma/setup-storage.ts against the new project first,
// so the buckets exist with the right visibility and limits.

type Entry = { name: string; id: string | null; metadata: { size?: number; mimetype?: string } | null };

const project = (which: "OLD" | "NEW") => {
  const url = process.env[`${which}_SUPABASE_URL`]?.replace(/\/$/, "");
  const key = process.env[`${which}_SUPABASE_SERVICE_ROLE_KEY`];
  if (!url || !key) throw new Error(`Set ${which}_SUPABASE_URL and ${which}_SUPABASE_SERVICE_ROLE_KEY.`);
  return { url, headers: { Authorization: `Bearer ${key}`, apikey: key } };
};

const old = project("OLD");
const next = project("NEW");

/** Storage lists one level at a time: an entry with no id is a folder, so walk into it. */
async function paths(bucket: string, prefix = ""): Promise<string[]> {
  const found: string[] = [];
  for (let offset = 0; ; offset += 100) {
    const response = await fetch(`${old.url}/storage/v1/object/list/${bucket}`, {
      method: "POST",
      headers: { ...old.headers, "Content-Type": "application/json" },
      body: JSON.stringify({ prefix, limit: 100, offset, sortBy: { column: "name", order: "asc" } }),
    });
    if (!response.ok) throw new Error(`Could not list ${bucket}/${prefix}: ${response.status} ${await response.text()}`);
    const page = (await response.json()) as Entry[];
    for (const entry of page) {
      const path = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
      if (entry.id === null) found.push(...(await paths(bucket, path)));
      else found.push(path);
    }
    if (page.length < 100) return found;
  }
}

const head = async (bucket: string, path: string) =>
  fetch(`${next.url}/storage/v1/object/${bucket}/${encodeURI(path)}`, { method: "HEAD", headers: next.headers });

async function copy(bucket: string, path: string) {
  const source = await fetch(`${old.url}/storage/v1/object/${bucket}/${encodeURI(path)}`, { headers: old.headers });
  if (!source.ok) throw new Error(`Could not read ${bucket}/${path}: ${source.status}`);
  const body = Buffer.from(await source.arrayBuffer());
  const upload = await fetch(`${next.url}/storage/v1/object/${bucket}/${encodeURI(path)}`, {
    method: "POST",
    headers: {
      ...next.headers,
      "Content-Type": source.headers.get("content-type") ?? "application/octet-stream",
      "Cache-Control": source.headers.get("cache-control") ?? "3600",
      "x-upsert": "true",
    },
    body: new Uint8Array(body),
  });
  if (!upload.ok) throw new Error(`Could not write ${bucket}/${path}: ${upload.status} ${await upload.text()}`);
  return body.length;
}

async function main() {
  const buckets = (await (await fetch(`${old.url}/storage/v1/bucket`, { headers: old.headers })).json()) as { id: string }[];
  let copied = 0;
  let skipped = 0;
  for (const { id: bucket } of buckets) {
    const all = await paths(bucket);
    console.log(`${bucket}: ${all.length} object${all.length === 1 ? "" : "s"}`);
    for (const path of all) {
      if ((await head(bucket, path)).ok) {
        skipped += 1;
        continue;
      }
      const bytes = await copy(bucket, path);
      copied += 1;
      console.log(`  copied ${path} (${(bytes / 1024).toFixed(0)} KB)`);
    }
  }
  console.log(`Done. ${copied} copied, ${skipped} already there.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

export {};
