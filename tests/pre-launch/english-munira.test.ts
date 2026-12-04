import assert from "node:assert/strict";
import { test } from "node:test";
import { englishShoppingGuide, englishShoppingPrompts } from "../../components/munira/english-shopping-guide";

test("visitor starters lead to working English shopping surfaces", () => {
  const [gifts, pickup, delivery] = englishShoppingPrompts.map(englishShoppingGuide);
  assert.ok(gifts.links.some(link => link.href === "/en/marketplace?view=stores"));
  assert.match(pickup.text, /not available from every stall/);
  assert.match(delivery.text, /depends on the stall/);
  assert.ok(delivery.links.some(link => link.href === "/en/shipping-policy"));
});

test("English guide does not promise international coverage or invent inventory", () => {
  assert.match(englishShoppingGuide("Do you ship internationally?").text, /eligible addresses in Saudi Arabia/);
  assert.deepEqual(englishShoppingGuide("I'd like Qassim dates").links,
    [{ href: "/en/marketplace?view=products&category=dates", label: "Saudi dates" }]);
  assert.match(englishShoppingGuide("How many packets are in stock?").text, /don’t have a verified answer/);
});

test("support, payment and seller questions keep to the correct English pages", () => {
  assert.equal(englishShoppingGuide("Can I return a damaged product?").links[0]?.href, "/en/returns-policy");
  assert.equal(englishShoppingGuide("Which cards can I pay with?").links[0]?.href, "/en/payment-policy");
  for (const noun of ["shop", "stall"]) assert.equal(englishShoppingGuide(`How do I open my own ${noun}?`).links[0]?.href, "/en/pricing");
  assert.equal(englishShoppingGuide("Which seller plans include Daftari?").links[0]?.href, "/en/pricing");
});
