import assert from "node:assert/strict";
import test from "node:test";
import {
  afterOpeningSellerStall, sellerBillingPath, sellerCreatePath, sellerPlan,
  sellerPlanFromDestination, sellerPlanHref, sellerPlanName, sellerRegisterHref,
} from "../../lib/i18n/english-seller-start";

test("passes exact, supported plan IDs between the English seller entry points", () => {
  const valid = ["FREE", "STARTER", "GROWTH", "PRO"] as const;
  for (const id of valid) {
    assert.equal(sellerPlan(id), id);
    assert.equal(sellerPlanFromDestination(sellerPlanHref(sellerBillingPath, id)), id);
    assert.equal(sellerPlanFromDestination(sellerPlanHref(sellerCreatePath, id)), id);
    assert.equal(sellerRegisterHref(id), "/en/register?role=seller&plan=" + id);
  }
  assert.equal(sellerPlanName("STARTER"), "Growth");
  assert.equal(sellerPlanName("GROWTH"), "Launch");
});

test("untrusted or unsupported input never creates a plan selection", () => {
  for (const input of [null, undefined, ["GROWTH"], "launch", "__proto__", "GROWTH&locale=ar"]) {
    assert.equal(sellerPlan(input), null);
  }
  assert.equal(sellerPlanFromDestination("https://example.test/en/seller/billing?plan=PRO"), null);
  assert.equal(sellerPlanFromDestination("/en/cart?plan=PRO"), null);
});

test("opening a free stall goes to overview; other intents go to English review", () => {
  assert.equal(afterOpeningSellerStall(null), "/en/seller");
  assert.equal(afterOpeningSellerStall("FREE"), "/en/seller");
  assert.equal(afterOpeningSellerStall("PRO"), "/en/seller/billing?plan=PRO");
});
