import assert from "node:assert/strict";
import test from "node:test";
import { contactProblem, contactReferenceSchema, contactSchema } from "../src/lib/contact";

const message = { firstName: "Ada", lastName: "Obi", email: "ada@example.test", subject: "Product Enquiry", message: "I would love a box like this one for my event." };

test("a message may carry the id of the project it is about, and nothing else about it", () => {
  assert.equal(contactSchema.parse({ ...message, portfolioId: "12" }).portfolioId, "12");
  assert.equal(contactSchema.parse(message).portfolioId, undefined);
  assert.equal("title" in contactSchema.parse({ ...message, title: "Forged" }), false);
  assert.equal(contactProblem({ ...message, portfolioId: "x".repeat(101) }) !== null, true);
});

test("a stored reference is read back only in the expected shape", () => {
  assert.equal(contactReferenceSchema.safeParse({ kind: "portfolio", id: "12", title: "Box", image: "/images/a.webp" }).success, true);
  assert.equal(contactReferenceSchema.safeParse(null).success, false);
  assert.equal(contactReferenceSchema.safeParse({ kind: "order", id: "1" }).success, false);
});
