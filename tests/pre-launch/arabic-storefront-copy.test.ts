import assert from "node:assert/strict";
import test from "node:test";
import { arabicStallCount } from "../../components/marketplace/store-count";
import {
  customDomainLabelAr, daftariLabelAr, muniraImageLabel,
  muniraMessageLabel, publicPlanFeatureAr, type PlanConfig,
} from "../../components/pricing/plan-types";

const plan: PlanConfig = {
  plan: "FREE", nameAr: "بداية", badgeAr: null, taglineAr: null,
  priceMonthly: 0, priceYearly: 0, maxProducts: 3,
  hasDaftari: false, hasAIFeatures: false, featuresAr: [],
};

test("Arabic souk count uses the proper singular, dual, and plural", () => {
  for (const [n, label] of [[0, "لا توجد بسطات"], [1, "بسطة واحدة"], [2, "بسطتان"], [3, "3 بسطات"], [4, "4 بسطات"], [10, "10 بسطات"], [11, "11 بسطة"], [24, "24 بسطة"]] as const) {
    assert.equal(arabicStallCount(n), label);
  }
});

test("public Arabic plan copy translates legacy display names without changing stored features", () => {
  assert.equal(publicPlanFeatureAr("دومين مخصص .com"), customDomainLabelAr);
  assert.equal(publicPlanFeatureAr("نطاق خاص للبسطـة"), customDomainLabelAr);
  assert.equal(publicPlanFeatureAr("نظام المحاسبة (دفاتري)"), daftariLabelAr);
  assert.equal(publicPlanFeatureAr("أكواد خصم مخصصة"), "أكواد خصم مخصصة");
});

test("Munira copy keeps the published quota numbers and avoids promising image availability", () => {
  assert.equal(muniraMessageLabel({ ...plan, muniraTrialMessages: 5 }), "5 رسائل تجريبية");
  assert.equal(muniraMessageLabel({ ...plan, plan: "PRO", muniraMonthlyMessages: 60 }), "60 رسالة شهريًا");
  assert.equal(muniraMessageLabel(plan), "غير متاحة");
  assert.equal(muniraImageLabel(plan), "3 صور تجريبية عند التفعيل");
  assert.equal(muniraImageLabel({ ...plan, plan: "GROWTH" }), "غير متاحة");
  assert.equal(muniraImageLabel({ ...plan, plan: "PRO", muniraMonthlyImages: 30 }), "30 صورة شهريًا عند التفعيل");
});
