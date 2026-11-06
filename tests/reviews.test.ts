import assert from "node:assert/strict";
import test from "node:test";
import { reviewSchema, summarizeReviews } from "../src/lib/reviews";

test("the summary is calculated from real ratings", () => {
  const summary = summarizeReviews([{ rating: 5, count: 3 }, { rating: 2, count: 1 }]);
  assert.equal(summary.count, 4);
  assert.equal(summary.average, 4.25);
  assert.deepEqual(summary.distribution, [3, 0, 0, 1, 0]);
});

test("no reviews gives an empty summary rather than an error", () => {
  assert.deepEqual(summarizeReviews([]), { average: 0, count: 0, distribution: [0, 0, 0, 0, 0] });
});

test("reviews must be complete and in range", () => {
  const good = { productSlug: "gift-box", rating: 5, body: "Lovely quality and fast delivery.", authorName: "Ada", email: "ADA@Example.com" };
  assert.equal(reviewSchema.parse(good).email, "ada@example.com");
  assert.throws(() => reviewSchema.parse({ ...good, rating: 6 }));
  assert.throws(() => reviewSchema.parse({ ...good, rating: 0 }));
  assert.throws(() => reviewSchema.parse({ ...good, rating: 2.5 }));
  assert.throws(() => reviewSchema.parse({ ...good, body: "short" }));
  assert.throws(() => reviewSchema.parse({ ...good, email: "nope" }));
});
