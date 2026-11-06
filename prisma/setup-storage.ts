// Creates the public media bucket. Safe to run more than once.
const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const IMAGES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];
const BUCKETS = [
  { id: process.env.SUPABASE_STORAGE_BUCKET ?? "media", public: true, file_size_limit: 50 * 1024 * 1024, allowed_mime_types: [...IMAGES, "video/mp4", "video/webm"] },
  { id: process.env.SUPABASE_CUSTOMER_BUCKET ?? "customer-uploads", public: false, file_size_limit: 10 * 1024 * 1024, allowed_mime_types: [...IMAGES, "application/pdf"] },
];

async function main() {
  if (!url || !key) throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.");
  const headers = { Authorization: `Bearer ${key}`, apikey: key, "Content-Type": "application/json" };
  for (const bucket of BUCKETS) {
    const existing = await fetch(`${url}/storage/v1/bucket/${bucket.id}`, { headers });
    if (existing.ok) {
      console.log(`Bucket ${bucket.id} already exists.`);
      continue;
    }
    const response = await fetch(`${url}/storage/v1/bucket`, { method: "POST", headers, body: JSON.stringify({ ...bucket, name: bucket.id }) });
    if (!response.ok) throw new Error(`Could not create ${bucket.id}: ${response.status} ${await response.text()}`);
    console.log(`Created ${bucket.public ? "public" : "private"} bucket ${bucket.id}.`);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
