import assert from "node:assert/strict";
import {test} from "node:test";
import {parseMoyasarVerification,verifyMoyasarWebhook} from "../../lib/moyasar-webhook-verification";
const payload={type:"webhook_verification",secret_token:"fixture-secret",live:false,data:{webhook_id:"c4bc247d-5288-4673-9b40-39c082ac7fbb",verification_code:"012345"}};
test("accept verification events without a payment ID and reject malformed events",()=>{
  assert.ok(parseMoyasarVerification(payload));
  assert.equal(parseMoyasarVerification({...payload,data:{...payload.data,verification_code:"123"}}),null);
  assert.equal(parseMoyasarVerification({...payload,type:"payment_paid"}),null);
  assert.equal(parseMoyasarVerification({...payload,secret_token:1}),null);
});
test("verifies with the correct mode and forwards the code only to Moyasar",async()=>{
  const original=globalThis.fetch;let calls=0;
  globalThis.fetch=async (url,init)=>{calls++;assert.equal(String(url),"https://api.moyasar.com/v1/webhooks/"+payload.data.webhook_id+"/verify");assert.equal(init?.method,"POST");assert.deepEqual(JSON.parse(String(init?.body)),{code:"012345"});return Response.json({id:payload.data.webhook_id,verified:true});};
  try {const event=parseMoyasarVerification(payload)!;assert.equal(await verifyMoyasarWebhook(event,"sk_live_fixture"),false);assert.equal(calls,0);assert.equal(await verifyMoyasarWebhook(event,"sk_test_fixture"),true);assert.equal(calls,1);}finally{globalThis.fetch=original;}
});
