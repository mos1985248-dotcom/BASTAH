import { test } from "node:test";
import assert from "node:assert/strict";
import { publicPlanNameAr } from "../../components/pricing/plan-types";

test("public plan labels omit the brand and decorative stars", () => {
  assert.equal(publicPlanNameAr({nameAr:"بسطة مارت بداية",plan:"FREE"}),"بداية");
  assert.equal(publicPlanNameAr({nameAr:"✨ بسطة مارت — نمو",plan:"STARTER"}),"نمو");
  assert.equal(publicPlanNameAr({nameAr:"أزهار",plan:"PRO"}),"أزهار");
  assert.equal(publicPlanNameAr({nameAr:"بسطة مارت",plan:"PRO"}),"ازدهار");
});
