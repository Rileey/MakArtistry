import assert from "node:assert/strict";
import test from "node:test";
import { MAX_COLOURS, colourConfigProblem, isColourList } from "../src/lib/colours";

test("a list of hex codes is accepted, as is one colour from an older cart", () => {
  assert.equal(colourConfigProblem(undefined), null);
  assert.equal(colourConfigProblem(["#a5668b", "#336699"]), null);
  assert.equal(colourConfigProblem("#A5668B"), null);
});

test("anything else is refused", () => {
  assert.match(colourConfigProblem(["rgb(1,2,3)"]) ?? "", /hex/);
  assert.match(colourConfigProblem(["#abc"]) ?? "", /hex/);
  assert.match(colourConfigProblem([12]) ?? "", /hex/);
  assert.match(colourConfigProblem({ a: "#a5668b" }) ?? "", /hex/);
  assert.match(colourConfigProblem(Array(MAX_COLOURS + 1).fill("#a5668b")) ?? "", /up to/);
});

test("staff see swatches only for hex lists", () => {
  assert.equal(isColourList("#a5668b, #336699"), true);
  assert.equal(isColourList("#a5668b"), true);
  assert.equal(isColourList("Navy and gold"), false);
});
