import assert from "node:assert/strict";
import test from "node:test";
import { displayStoreName, displayStoreNameLanguage, isEnglishStoreName, literalStoreName, literalStoreNameMatches } from "../../lib/i18n/store-name-en";

test("English shop display gives priority to merchant-approved names, then exact editorial translations", () => {
  const expected = [
    ["نكهة البيت", "Flavor of Home"],
    ["تمور القصيم", "Al Qassim Dates"],
    ["متجر جنى", "Jana Stall"],
    ["فن القهوة", "The Art of Coffee"],
  ];
  for (const [nameAr, nameEn] of expected) {
    assert.equal(displayStoreName({ nameAr }), nameEn);
    assert.equal(displayStoreNameLanguage({ nameAr }), "en");
    assert.equal(displayStoreName({ nameAr, nameEn: "   " }), nameEn);
    assert.equal(displayStoreName({ nameAr, nameEn: "  Merchant's Brand  " }), "Merchant's Brand");
  }
  assert.equal(literalStoreName("فَنّ   القهوة"), "The Art of Coffee");
  assert.equal(literalStoreName("  A&B Artisan  "), "A&B Artisan");
  assert.equal(displayStoreName({ nameAr: "اسم من أسرة محلية" }), "اسم من أسرة محلية");
  assert.equal(displayStoreNameLanguage({ nameAr: "اسم من أسرة محلية" }), "ar");
});

test("draft shop names reject untranslated, oversized, or malformed output", () => {
  for (const name of ["Jana Shop", "Café 12", "Noura & Co."]) assert.equal(isEnglishStoreName(name), true);
  for (const name of ["J", "متجر جنى", "Jana\nShop", "<script>", "123", "A".repeat(101), "Jana\u202E Shop"]) {
    assert.equal(isEnglishStoreName(name), false, name);
  }
});

test("editorial names are searchable without persisting a translation", () => {
  assert.deepEqual(literalStoreNameMatches("  QASSIM "), ["تمور القصيم"]);
  assert.deepEqual(literalStoreNameMatches("coffee"), ["فن القهوة"]);
  assert.deepEqual(literalStoreNameMatches(""), []);
});

test("seller's existing save contract accepts a reviewed name and supports clearing it", async () => {
  const { updateStoreSchema } = await import("../../lib/validation");
  assert.deepEqual(updateStoreSchema.parse({ nameEn: "  Jana Shop  " }), { nameEn: "Jana Shop" });
  assert.deepEqual(updateStoreSchema.parse({ nameEn: null }), { nameEn: null });
  assert.deepEqual(updateStoreSchema.parse({ city: "الرياض" }), { city: "الرياض" });
  assert.equal(updateStoreSchema.safeParse({ nameEn: "متجر جنى" }).success, false);
});

test("preserves approved brand names and searches the former editorial spelling", () => {
  assert.equal(displayStoreName({ nameAr: "متجر جنى", nameEn: "Jana Shop" }), "Jana Shop");
  assert.deepEqual(literalStoreNameMatches("Jana Shop"), ["متجر جنى"]);
  assert.deepEqual(literalStoreNameMatches("Jana Stall"), ["متجر جنى"]);
});
