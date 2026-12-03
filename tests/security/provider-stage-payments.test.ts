import assert from "node:assert/strict";
import test from "node:test";
import { fetchMoyasarInvoice, validateMoyasarKey } from "../../lib/moyasar";
import { findHook } from "../../lib/merchant-moyasar-connect";
import { verifyMoyasarWebhook } from "../../lib/moyasar-webhook-verification";

test("provider staging rejects live keys and does not enroll production webhooks", async () => {
  const original = globalThis.fetch;
  const prior = process.env.BASTAH_PROVIDER_TEST_ONLY;
  let calls = 0;
  process.env.BASTAH_PROVIDER_TEST_ONLY = "1";
  globalThis.fetch = async () => { calls++; return Response.json({id:"fixture"}); };
  try {
    await assert.rejects(fetchMoyasarInvoice("sk_live_fixture","fixture"),/Test credentials/);
    assert.equal(await validateMoyasarKey("sk_live_fixture"),false);
    await assert.rejects(findHook({publishableKey:"pk_test_fixture",secretKey:"sk_test_fixture",webhookSecret:"fixture"}, "https://bastah-three.vercel.app/api/payments/moyasar/webhook"),/enrollment is disabled/);
    assert.equal(await verifyMoyasarWebhook({webhookId:"fixture",code:"000000",secretToken:"fixture",live:false}, "sk_test_fixture"),false);
    assert.equal(calls,0);
    assert.equal((await fetchMoyasarInvoice("sk_test_fixture","fixture")).id,"fixture");
    assert.equal(calls,1);
  } finally {
    globalThis.fetch=original;
    if (prior===undefined) delete process.env.BASTAH_PROVIDER_TEST_ONLY;
    else process.env.BASTAH_PROVIDER_TEST_ONLY=prior;
  }
});
