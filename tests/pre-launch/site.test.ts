import assert from "node:assert/strict";
import { test } from "node:test";
import { SHIPPING_COMMISSION_SAR, SHIPPING_FEE_COPY } from "../../src/config/site";

test("commercial copy reflects approved external shipping charge, not sales commission", () => {
  assert.equal(SHIPPING_COMMISSION_SAR, 3);
  assert.ok(SHIPPING_FEE_COPY.includes(String(SHIPPING_COMMISSION_SAR)));
  assert.ok(SHIPPING_FEE_COPY.includes("شركات الشحن الخارجية"));
  assert.ok(SHIPPING_FEE_COPY.includes("بخلاف تكلفة الشحن"));
});
