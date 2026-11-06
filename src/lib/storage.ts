import "server-only";

// Supabase Storage over its REST API. The service key stays on the server: browsers
// only ever receive a short-lived signed upload URL.
const BUCKET = process.env.SUPABASE_STORAGE_BUCKET ?? "media";
export const CUSTOMER_BUCKET = process.env.SUPABASE_CUSTOMER_BUCKET ?? "customer-uploads";

function config() {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase Storage is not configured.");
  return { url, headers: { Authorization: `Bearer ${key}`, apikey: key } };
}

export const storageConfigured = () => Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

export function publicUrl(path: string) {
  return `${config().url}/storage/v1/object/public/${BUCKET}/${path}`;
}

export async function createSignedUpload(path: string, bucket = BUCKET) {
  const { url, headers } = config();
  const response = await fetch(`${url}/storage/v1/object/upload/sign/${bucket}/${path}`, { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: "{}" });
  if (!response.ok) throw new Error(`Storage refused the upload (${response.status}).`);
  const body = (await response.json()) as { url: string };
  return { uploadUrl: `${url}/storage/v1${body.url}` };
}

// Reads only the first bytes, enough to confirm what the file really is.
export async function readObjectStart(path: string) {
  const response = await fetch(publicUrl(path), { headers: { Range: "bytes=0-31" }, cache: "no-store" });
  if (!response.ok) return null;
  const total = Number(response.headers.get("content-range")?.split("/")[1] ?? response.headers.get("content-length"));
  return { bytes: new Uint8Array(await response.arrayBuffer()), byteSize: total };
}

export async function readPrivateObjectStart(path: string, bucket: string) {
  const { url, headers } = config();
  const response = await fetch(`${url}/storage/v1/object/${bucket}/${path}`, { headers: { ...headers, Range: "bytes=0-31" }, cache: "no-store" });
  if (!response.ok) return null;
  const total = Number(response.headers.get("content-range")?.split("/")[1] ?? response.headers.get("content-length"));
  return { bytes: new Uint8Array(await response.arrayBuffer()), byteSize: total };
}

export async function createSignedReadUrl(path: string, bucket: string, expiresIn = 3600) {
  const { url, headers } = config();
  const response = await fetch(`${url}/storage/v1/object/sign/${bucket}/${path}`, { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ expiresIn }) });
  if (!response.ok) throw new Error(`Storage refused the link (${response.status}).`);
  const body = (await response.json()) as { signedURL: string };
  return `${url}/storage/v1${body.signedURL}`;
}

export async function removeObjects(paths: string[], bucket = BUCKET) {
  const { url, headers } = config();
  const response = await fetch(`${url}/storage/v1/object/${bucket}`, { method: "DELETE", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ prefixes: paths }) });
  if (!response.ok) throw new Error(`Storage refused the delete (${response.status}).`);
}

export const removeObject = (path: string, bucket = BUCKET) => removeObjects([path], bucket);
