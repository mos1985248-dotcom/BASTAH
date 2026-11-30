import assert from "node:assert/strict";
import test from "node:test";
import { redactCredentials, filterOutput } from "../../lib/munira/security";
import { redactPrompt } from "../../lib/munira/context";
test("redact complete repeated synthetic credentials in prompts and responses", () => {
  const fixtures = ["sk_test_fixture_abcdef123456","sk-live-fixture-abcdef123456","sb_secret_fixture_abcdef123456","eyJfixture.payload.signature","postgresql://fixture:password@localhost/db","UPSTASH_REDIS_REST_TOKEN=fixture_token"];
  for (const secret of fixtures) {
    const input = secret + " ثم " + secret;
    for (const fn of [redactCredentials, filterOutput, redactPrompt]) {
      const output = fn(input);
      assert.ok(!output.includes(secret));
      assert.equal((output.match(/محتوى محجوب/g) ?? []).length, 2);
    }
  }
  assert.equal(redactPrompt("أريد وصف منتج تمر"),"أريد وصف منتج تمر");
  assert.equal(filterOutput("/api/ai/images/example"),"/api/ai/images/example");
});
