import assert from "node:assert/strict";
import test from "node:test";

import { cartImageSrc } from "../src/lib/cart-image";

process.env.NEXT_PUBLIC_MEDIA_HOST = "newref.supabase.co";

const OLD = "https://oldref.supabase.co/storage/v1/object/public/media/makartistry/products/baki.webp";
const NEW = "https://newref.supabase.co/storage/v1/object/public/media/makartistry/products/baki.webp";

test("a cart saved against the old storage project is repointed at the current one", () => {
  assert.equal(cartImageSrc(OLD), NEW);
});

test("a photo already on the current project is left exactly as it is", () => {
  assert.equal(cartImageSrc(NEW), NEW);
});

test("an app-served file needs no repair", () => {
  assert.equal(cartImageSrc("/images/foq.svg"), "/images/foq.svg");
});

test("anything that is not a storage URL is dropped rather than passed to next/image", () => {
  // next/image throws on a host it does not allow, which would take the whole cart down.
  assert.equal(cartImageSrc("https://example.com/photo.jpg"), undefined);
  assert.equal(cartImageSrc("not a url"), undefined);
  assert.equal(cartImageSrc(""), undefined);
  assert.equal(cartImageSrc(undefined), undefined);
  assert.equal(cartImageSrc(null), undefined);
});
