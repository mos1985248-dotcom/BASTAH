import assert from "node:assert/strict";
import test from "node:test";
import { supportAnswer } from "../../lib/munira/support-guide";

test("recognizes bounded public policy questions in both locales without an AI call", () => {
  assert.equal(supportAnswer("كيف تُحسب تكلفة الشحن؟", "ar")?.href, "/shipping-policy");
  assert.equal(supportAnswer("ما طرق الدفع المتاحة؟", "ar")?.href, "/payment-policy");
  assert.equal(supportAnswer("How can I reset my password?", "en")?.href, "/en/reset-password");
  assert.equal(supportAnswer("How are shipping costs calculated?", "en")?.href, "/en/shipping-policy");
});

test("unknown, personal and unrelated questions are escalated without an answer", () => {
  for (const value of ["اشرح حالتي بالتفصيل", "ما هي تكلفة الطلب 12345 بالضبط", "Promise me a result today", "Claim my ticket", "a".repeat(241)]) {
    assert.equal(supportAnswer(value, "ar"), null);
    assert.equal(supportAnswer(value, "en"), null);
  }
});
