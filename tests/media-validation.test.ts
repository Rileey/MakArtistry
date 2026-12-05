import test from "node:test";
import assert from "node:assert/strict";
import { mediaKindForMime, mediaSizeLimit, validateMediaSignature } from "../src/lib/media-validation";

test("media MIME allowlist excludes SVG and executable content", () => { assert.equal(mediaKindForMime("image/svg+xml"), null); assert.equal(mediaKindForMime("application/x-msdownload"), null); });
test("PNG signature is checked independently from the declared MIME", () => { assert.equal(validateMediaSignature(Uint8Array.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]), "image/png"), true); assert.equal(validateMediaSignature(Uint8Array.from([0x4d,0x5a]), "image/png"), false); });
test("video and image size limits remain distinct", () => { assert.equal(mediaSizeLimit("IMAGE"), 10 * 1024 * 1024); assert.equal(mediaSizeLimit("VIDEO"), 50 * 1024 * 1024); });

test("stored upload paths must match the expected shape and folder", async () => {
  const { isStoredPath } = await import("../src/lib/media-storage-path");
  const path = "makartistry/products/123e4567-e89b-12d3-a456-426614174000.png";
  assert.equal(isStoredPath(path, "makartistry/products"), true);
  assert.equal(isStoredPath(path, "makartistry/blog"), false);
  assert.equal(isStoredPath("makartistry/products/../../secret.png", "makartistry/products"), false);
  assert.equal(isStoredPath("other/123e4567-e89b-12d3-a456-426614174000.png", "other"), false);
});

test("new libraries get their own folder, and nothing outside makartistry/ is accepted", async () => {
  const { isStoredPath } = await import("../src/lib/media-storage-path");
  const { mediaFolderSchema } = await import("../src/lib/media-validation");
  const { isBuiltInLibrary, libraryFolder } = await import("../src/lib/media-libraries");
  assert.equal(libraryFolder("Weddings & Events"), "makartistry/weddings-events");
  assert.equal(libraryFolder("!!!"), null);
  assert.equal(mediaFolderSchema.safeParse("makartistry/weddings-events").success, true);
  for (const bad of ["makartistry/../secret", "other/weddings", "makartistry/Weddings", "makartistry/a/b"]) assert.equal(mediaFolderSchema.safeParse(bad).success, false, bad);
  assert.equal(isStoredPath("makartistry/weddings-events/123e4567-e89b-12d3-a456-426614174000.webp", "makartistry/weddings-events"), true);
  assert.equal(isBuiltInLibrary("makartistry/blog"), true);
  assert.equal(isBuiltInLibrary("makartistry/weddings-events"), false);
});
