import assert from "node:assert/strict";
import test from "node:test";
import { englishStallDescription, reviewedEnglishStallBio } from "../../lib/i18n/store-bio-en";

test("English cards use translated or authored English descriptions, never untranslated Arabic", () => {
  assert.equal(englishStallDescription("  Baked treats. ", "مخبوزات"), "Baked treats.");
  assert.equal(englishStallDescription(null, "Original English description"), "Original English description");
  assert.equal(englishStallDescription(null, "مخبوزات"), null);
  assert.equal(englishStallDescription("Baked مخبوزات", "مخبوزات"), null);
  assert.equal(englishStallDescription(null, null), null);
});

test("known demo bios are translated only for the exact current publicly authored description", () => {
  const source = "بسطة تجريبية · تمور ومذاقات النخلة";
  assert.equal(reviewedEnglishStallBio({slug:"تمور-القصيم-6iy7y",shortDesc:source}),"Dates and flavours of the date palm.");
  assert.equal(reviewedEnglishStallBio({slug:"تمور-القصيم-6iy7y",shortDesc:"وصف جديد"}),null);
  assert.equal(reviewedEnglishStallBio({slug:"any-new-stall",shortDesc:source}),null);
  assert.equal(reviewedEnglishStallBio({slug:"متجر-جنى-d9lg1",shortDesc:"بسطة تجريبية · منسوجات وسلال للبيت"}),"Textiles and baskets for the home.");
});
