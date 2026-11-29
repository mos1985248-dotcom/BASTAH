import test from "node:test";
import assert from "node:assert/strict";
import { normalizeProductDescription, PRODUCT_DESCRIPTION_LIMIT } from "../../lib/munira/product-description";

test("keeps a valid Arabic description", () => {
  assert.equal(normalizeProductDescription("  تمر سكري، خيار مناسب للضيافة.  "), "تمر سكري، خيار مناسب للضيافة.");
});
test("bounds descriptions to the product schema limit without cutting a word", () => {
  const result = normalizeProductDescription("تمر سكري مناسب للضيافة ".repeat(12));
  assert.ok(result && result.length <= PRODUCT_DESCRIPTION_LIMIT && result.endsWith("…"));
});
test("rejects blank, non-Arabic and unsafe output", () => {
  for (const input of ["", "English only", "وصف [محتوى محجوب]", "وصف https://example.com", "<script>وصف"]) assert.equal(normalizeProductDescription(input), null);
});
