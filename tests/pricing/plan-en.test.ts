import assert from "node:assert/strict";
import test from "node:test";
import type { PlanConfig } from "../../components/pricing/plan-types";
import { englishPlanCard } from "../../lib/i18n/plan-en";

const base: PlanConfig = {
  plan: "FREE",
  nameAr: "بسطة مارت بداية",
  taglineAr: "خطوتك الأولى للسوق",
  badgeAr: null,
  priceMonthly: 0,
  priceYearly: 0,
  maxProducts: 3,
  hasDaftari: false,
  hasAIFeatures: false,
  featuresAr: [],
};

test("English plan labels follow the live Arabic names, not the internal tier keys", () => {
  assert.equal(englishPlanCard(base).name, "Beginning");
  assert.equal(englishPlanCard({ ...base, plan: "STARTER", nameAr: "بسطة نمو" }).name, "Growth");
  assert.equal(englishPlanCard({ ...base, plan: "GROWTH", nameAr: "انطلاق" }).name, "Launch");
  assert.equal(englishPlanCard({ ...base, plan: "PRO", nameAr: "ازدهار" }).name, "Prosperity");
  assert.equal(englishPlanCard({ ...base, nameAr: "أزهار" }).name, "Blossoms");
  assert.equal(englishPlanCard({ ...base, nameAr: "تجربة" }).name, "Beginning");
});

test("English plan display retains source prices, billing, caps and feature flags", () => {
  const free = englishPlanCard(base);
  assert.equal(free.monthly, "Free");
  assert.equal(free.annual, undefined);
  assert.equal(free.features[0], "Up to 3 products");
  assert(free.features.includes("3 one-time trial images (coming soon)"));
  const paid = englishPlanCard({
    ...base, plan: "PRO", nameAr: "ازدهار", priceMonthly: 218.5, priceYearly: 2100,
    maxProducts: null, hasDaftari: true, badgeAr: "الأكثر شعبية ⭐",
    hasCustomDomain: true, muniraMonthlyMessages: 60, muniraMonthlyImages: 4, hasPrioritySupport: true,
  });
  assert.equal(paid.monthly, "SAR 218.5 / month");
  assert.equal(paid.annual, "SAR 2,100 billed yearly");
  assert.equal(paid.badge, "Best for getting started");
  assert(paid.features.includes("Unlimited products"));
  assert(paid.features.includes("Daftari bookkeeping included"));
  assert(paid.features.includes("Custom stall domain"));
  assert(paid.features.includes("Munira: 60 messages per month"));
  assert(paid.features.includes("4 images per month (coming soon)"));
  assert(paid.features.includes("Priority support"));
  assert(!paid.features.includes("Verified stall badge"));
});
