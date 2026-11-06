import assert from "node:assert/strict";
import test from "node:test";
import { parseCustomization } from "../src/lib/admin/format";
import { safeFileName, stripUploadTokens, uploadIdsIn, uploadToken } from "../src/lib/customer-uploads";
import { validateMediaSignature } from "../src/lib/media-validation";

test("tokens survive the cart and yield their IDs once each", () => {
  const token = uploadToken("cmabc123", "my photo.png");
  const customization = { refs: [token, token], illustration: { references: [uploadToken("cmdef456", "b.pdf")] } };
  assert.deepEqual(uploadIdsIn(customization), ["cmabc123", "cmdef456"]);
  assert.deepEqual(uploadIdsIn(undefined), []);
  assert.equal(stripUploadTokens(token), "my photo.png");
});

test("staff see file names rather than tokens", () => {
  const rows = parseCustomization(JSON.stringify({ menuUpload: [uploadToken("cmabc123", "menu.pdf"), uploadToken("cmdef456", "two.png")] }));
  assert.deepEqual(rows, [{ label: "Menu upload", value: "menu.pdf, two.png" }]);
});

test("file names are made safe to store and show", () => {
  assert.equal(safeFileName('../../etc/<script>"x".png'), ".._.._etc__script__x_.png");
  assert.equal(safeFileName("Àdùnní menu (final).pdf"), "Àdùnní menu (final).pdf");
  assert.equal(safeFileName("   "), "file");
});

test("a PDF is recognised by its content", () => {
  assert.equal(validateMediaSignature(new TextEncoder().encode("%PDF-1.7 rest"), "application/pdf"), true);
  assert.equal(validateMediaSignature(new TextEncoder().encode("<html>not a pdf"), "application/pdf"), false);
});

test("abandoned files get 14 days once verified and 1 day otherwise", async () => {
  const { abandonedCutoffs } = await import("../src/lib/customer-uploads");
  const now = new Date("2026-11-20T00:00:00Z");
  const { verifiedBefore, unverifiedBefore } = abandonedCutoffs(now);
  assert.equal(verifiedBefore.toISOString(), "2026-11-06T00:00:00.000Z");
  assert.equal(unverifiedBefore.toISOString(), "2026-11-19T00:00:00.000Z");
});
