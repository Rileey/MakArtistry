import assert from "node:assert/strict";
import test from "node:test";
import { describeReference, emptyReferenceChoice, hasReference, referenceConfigProblem, referenceEntries, referenceReady } from "../src/lib/reference";

const file = "upload:abc123|sketch.png";
const link = "https://drive.google.com/folder/1";

test("only the chosen kind of reference is sent", () => {
  const both = { mode: "link" as const, files: [file], link };
  assert.deepEqual(referenceEntries(both), { referenceLink: link });
  assert.deepEqual(referenceEntries({ ...both, mode: "file" }, "-2"), { "references-2": [file] });
  assert.deepEqual(referenceEntries(emptyReferenceChoice), {});
  assert.deepEqual(referenceEntries({ mode: "link", files: [], link: "   " }), {});
  assert.equal(hasReference(emptyReferenceChoice), false);
  assert.equal(describeReference(both, (token) => token.split("|")[1]), link);
  assert.equal(describeReference({ ...both, mode: "file" }, (token) => token.split("|")[1]), "sketch.png");
});

test("a link must be http or https before moving on", () => {
  assert.equal(referenceReady({ mode: "link", files: [], link: "" }), true);
  assert.equal(referenceReady({ mode: "link", files: [], link: link }), true);
  assert.equal(referenceReady({ mode: "link", files: [], link: "drive.google.com/x" }), false);
  assert.equal(referenceReady({ mode: "link", files: [], link: "javascript:alert(1)" }), false);
  assert.equal(referenceReady({ mode: "link", files: [], link: `https://x.com/${"a".repeat(500)}` }), false);
  assert.equal(referenceReady({ mode: "file", files: [], link: "not a link" }), true);
});

test("the server refuses a bad link or a link with files", () => {
  assert.equal(referenceConfigProblem({ purpose: "x", referenceLink: link }), null);
  assert.equal(referenceConfigProblem({ "references-1": [file], "referenceLink-2": link }), null);
  assert.match(referenceConfigProblem({ referenceLink: "ftp://x" }) ?? "", /http/);
  assert.match(referenceConfigProblem({ referenceLink: ["https://x.com"] }) ?? "", /http/);
  assert.match(referenceConfigProblem({ "referenceLink-1": link, "references-1": [file] }) ?? "", /not both/);
});
