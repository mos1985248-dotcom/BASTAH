import assert from "node:assert/strict";
import test from "node:test";
import { publicPlanNameAr } from "../../components/pricing/plan-types";

test("public Arabic plan names omit both current and legacy brand prefixes", () => {
  assert.equal(publicPlanNameAr({ plan: "FREE", nameAr: "بسطة مارت بداية" }), "بداية");
  assert.equal(publicPlanNameAr({ plan: "STARTER", nameAr: " بسطة نمو " }), "نمو");
  assert.equal(publicPlanNameAr({ plan: "GROWTH", nameAr: "بسطة مارت   انطلاق" }), "انطلاق");
  assert.equal(publicPlanNameAr({ plan: "PRO", nameAr: "ازدهار" }), "ازدهار");
  assert.equal(publicPlanNameAr({ plan: "PRO", nameAr: "✨ أزهار" }), "أزهار");
  assert.equal(publicPlanNameAr({ plan: "PRO", nameAr: "بسطة مارت" }), "ازدهار");
});
