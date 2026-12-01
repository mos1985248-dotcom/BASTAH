import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeSaudiMobile } from "../../lib/phone";
import { SHIPPING_COMMISSION_SAR, SHIPPING_FEE_COPY, publicCategoryName } from "../../src/config/site";

test("commercial copy reflects approved external shipping charge, not sales commission", () => {
  assert.equal(SHIPPING_COMMISSION_SAR, 3);
  assert.ok(SHIPPING_FEE_COPY.includes(String(SHIPPING_COMMISSION_SAR)));
  assert.ok(SHIPPING_FEE_COPY.includes("شركات الشحن الخارجية"));
  assert.ok(SHIPPING_FEE_COPY.includes("بخلاف تكلفة الشحن"));
});

test("Saudi mobile normalization accepts local and international Arabic digits", () => {
  for (const phone of ["0512345678", "512345678", "+966512345678", "00966512345678", "٠٥١٢٣٤٥٦٧٨", "۰۵۱۲۳۴۵۶۷۸"]) assert.equal(normalizeSaudiMobile(phone), "+966512345678");
  for (const phone of ["", "1234", "+971512345678", "0112345678", "05123456789", "abc"]) assert.equal(normalizeSaudiMobile(phone), null);
});

test("home decor display rename preserves other merchant-configured labels", () => {
  assert.equal(publicCategoryName("home-decor", "أزياء وديكور منزلي"), "ديكور منزلي");
  assert.equal(publicCategoryName("home-decor", "أثاث منزلي"), "أثاث منزلي");
  assert.equal(publicCategoryName("other", "أزياء وديكور منزلي"), "أزياء وديكور منزلي");
});
