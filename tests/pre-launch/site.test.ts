import assert from "node:assert/strict";
import { test } from "node:test";
import { formatNumber } from "../../lib/format-number";
import { deliveryCoverage } from "../../src/config/coverage";
import { normalizeSaudiMobile } from "../../lib/phone";
import { SHIPPING_COMMISSION_SAR, SHIPPING_FEE_COPY, publicCategoryName, resolveSiteOrigin, absoluteShareImage } from "../../src/config/site";

test("commercial copy reflects approved external shipping charge, not sales commission", () => {
  assert.equal(SHIPPING_COMMISSION_SAR, 3);
  assert.ok(SHIPPING_FEE_COPY.includes(String(SHIPPING_COMMISSION_SAR)));
  assert.ok(SHIPPING_FEE_COPY.includes("عبر شركات الشحن"));
  assert.ok(!SHIPPING_FEE_COPY.includes("الخارجية"));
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

test("canonical site origin prefers explicit valid configuration", () => {
  assert.equal(resolveSiteOrigin("https://shop.example/", "https://app.example"), "https://shop.example");
  assert.equal(resolveSiteOrigin("https://user:pass@shop.example", "https://app.example"), "https://app.example");
  assert.equal(resolveSiteOrigin("https://shop.example/path", "http://localhost:3000"), "http://localhost:3000");
});
test("share images have absolute safe URLs and reject invalid values", () => {
  const origin = "https://shop.example";
  assert.equal(absoluteShareImage("/images/cover.webp", origin), origin + "/images/cover.webp");
  assert.equal(absoluteShareImage("https://media.example/cover.webp", origin), "https://media.example/cover.webp");
  for (const value of ["//other.example/a", "javascript:alert(1)", "https://user:pass@media.example/a", "http://media.example/a", null]) {
    assert.equal(absoluteShareImage(value, origin), origin + "/images/bastah-share.jpg");
  }
});

test("Arabic digits default to Latin but preserve alternative digits and leading zeroes", () => {
  assert.equal(formatNumber(4, "ar", { minimumIntegerDigits: 2 }, "latin"), "04");
  assert.equal(formatNumber(4, "ar", { minimumIntegerDigits: 2 }, "arab"), "٠٤");
  assert.equal(formatNumber(3.5, "en", undefined, "arab"), "3.5");
});

test("coverage copy only names a configured city and supports locale overrides", () => {
  assert.doesNotMatch(deliveryCoverage().ar, /حاليًا في/);
  assert.equal(deliveryCoverage({city:"Buraidah"}).en, "Delivery currently available in Buraidah");
  assert.equal(deliveryCoverage({city:"بريدة"}).ar, "التوصيل متاح حاليًا في بريدة");
  assert.doesNotMatch(deliveryCoverage({city:"بريدة"}).en, /بريدة/);
  assert.equal(deliveryCoverage({city:"بريدة", english:"Delivery currently available in Buraidah"}).en, "Delivery currently available in Buraidah");
});
