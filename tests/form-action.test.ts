import assert from "node:assert/strict";
import test from "node:test";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { formAction } from "../src/lib/admin/form-action";
import { FormError } from "../src/lib/form-error";

const reason = async (save: () => Promise<unknown>) => (await formAction(save)).error;

test("a successful save reports nothing", async () => {
  assert.deepEqual(await formAction(async () => "saved"), {});
});

test("a problem the person can fix is shown as written", async () => {
  assert.equal(await reason(async () => { throw new FormError("A published product needs at least one image."); }), "A published product needs at least one image.");
});

test("schema failures read as plain English", async () => {
  const schema = z.object({ basePrice: z.string().min(2), slug: z.string().regex(/^[a-z]+$/), name: z.string().max(1), note: z.string().min(2, "Add a note.") });
  const failing = (value: object) => reason(async () => schema.parse({ basePrice: "ok", slug: "ok", name: "a", note: "ok", ...value }));
  assert.equal(await failing({ basePrice: "" }), "Base price is too short.");
  assert.equal(await failing({ name: "too long" }), "Name is too long.");
  assert.equal(await failing({ slug: "Not Valid" }), "Slug can only use lowercase letters, numbers and hyphens.");
  assert.equal(await failing({ note: "" }), "Add a note.");
});

test("a taken slug says so", async () => {
  const taken = new Prisma.PrismaClientKnownRequestError("Unique constraint", { code: "P2002", clientVersion: "6", meta: { target: ["slug"] } });
  assert.equal(await reason(async () => { throw taken; }), "That slug is already in use. Choose another.");
});

test("unexpected failures never reveal their details", async () => {
  const original = console.error;
  console.error = () => {};
  const message = await reason(async () => { throw new Error("connection to 10.0.0.1 refused"); });
  console.error = original;
  assert.equal(message, "That didn’t save, so nothing was changed. Please try again.");
});

test("redirects pass straight through", async () => {
  const redirect = Object.assign(new Error("NEXT_REDIRECT"), { digest: "NEXT_REDIRECT;replace;/admin;307;" });
  await assert.rejects(formAction(async () => { throw redirect; }), (error) => error === redirect);
});

test("a failure inside a list is named after the list, not its index", async () => {
  const schema = z.object({ tagIds: z.array(z.string().cuid()) });
  assert.equal(await reason(async () => schema.parse({ tagIds: ["not-a-cuid"] })), "Tag ids isn’t valid.");
});
