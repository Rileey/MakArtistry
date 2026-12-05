// Browser side of an admin upload: ask for a signed address, send the file straight to storage, then
// let the server check and record it. Used by the media page and the article image dialog.

async function postJson(url: string, body: unknown) {
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "Upload failed. Try again.");
  return data;
}

async function imageSize(file: File) {
  if (!file.type.startsWith("image/")) return {};
  try {
    const bitmap = await createImageBitmap(file);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
  } catch {
    return {};
  }
}

export async function uploadMedia(file: File, details: { folder: string; altText: string }) {
  const body = { mimeType: file.type, folder: details.folder, altText: details.altText };
  const { path, uploadUrl } = (await postJson("/api/admin/media/sign", { ...body, byteSize: file.size })) as { path: string; uploadUrl: string };
  // The file goes straight to storage, so it never hits the 4.5 MB limit on Vercel functions.
  const stored = await fetch(uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
  if (!stored.ok) throw new Error("The file could not be uploaded. Try again.");
  const { asset } = (await postJson("/api/admin/media/complete", { ...body, path, ...(await imageSize(file)) })) as { asset: { id: string; url: string; altText: string } };
  return asset;
}
