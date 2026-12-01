import assert from "node:assert/strict";
import { test } from "node:test";
import { SHIPPING_COMMISSION_SAR, SHIPPING_FEE_COPY, publicCategoryName } from "../../src/config/site";

test("commercial copy reflects approved external shipping charge, not sales commission", () => {
  assert.equal(SHIPPING_COMMISSION_SAR, 3);
  assert.ok(SHIPPING_FEE_COPY.includes(String(SHIPPING_COMMISSION_SAR)));
  assert.ok(SHIPPING_FEE_COPY.includes("شركات الشحن الخارجية"));
  assert.ok(SHIPPING_FEE_COPY.includes("بخلاف تكلفة الشحن"));
});

test("home decor display rename preserves other merchant-configured labels", () => {
  assert.equal(publicCategoryName("home-decor", "أزياء وديكور منزلي"), "ديكور منزلي");
  assert.equal(publicCategoryName("home-decor", "أثاث منزلي"), "أثاث منزلي");
  assert.equal(publicCategoryName("other", "أزياء وديكور منزلي"), "أزياء وديكور منزلي");
});
