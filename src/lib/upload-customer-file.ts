import { CUSTOMER_UPLOAD_MAX_BYTES, CUSTOMER_UPLOAD_TYPES, uploadToken } from "@/lib/customer-uploads";

async function post(url: string, body: unknown) {
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = (await response.json().catch(() => ({}))) as { error?: string; id?: string; uploadUrl?: string; fileName?: string };
  if (!response.ok) throw new Error(data.error ?? "That file could not be uploaded. Please try again.");
  return data;
}

// Sends one file straight to private storage and returns the token to keep with the order.
export async function uploadCustomerFile(file: File) {
  if (!CUSTOMER_UPLOAD_TYPES.includes(file.type)) throw new Error(`${file.name}: please use a JPG, PNG, WebP, GIF, AVIF or PDF.`);
  if (file.size > CUSTOMER_UPLOAD_MAX_BYTES) throw new Error(`${file.name} is over the 10 MB limit.`);
  const { id, uploadUrl } = await post("/api/uploads/sign", { fileName: file.name, mimeType: file.type, byteSize: file.size });
  const stored = await fetch(uploadUrl!, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
  if (!stored.ok) throw new Error(`${file.name} could not be uploaded. Please try again.`);
  const { fileName } = await post("/api/uploads/complete", { id });
  return uploadToken(id!, fileName!);
}
