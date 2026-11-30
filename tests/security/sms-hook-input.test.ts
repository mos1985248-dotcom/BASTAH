import assert from "node:assert/strict";
import test from "node:test";
import { createHmac } from "node:crypto";
import { readBoundedWebhookBody, parseSmsHookPayload, WebhookBodyError } from "../../lib/sms-hook-input";
import { verifyStandardWebhook } from "../../lib/standard-webhooks";
function fixture(chunks: Uint8Array[], headers = new Headers()) {
  return {headers, body:new ReadableStream<Uint8Array>({start(c){for (const chunk of chunks)c.enqueue(chunk);c.close();}})};
}
const enc = new TextEncoder();
test("webhook body bounds bytes even without a declared content length",async()=>{
  await assert.rejects(readBoundedWebhookBody(fixture([enc.encode("abc"),enc.encode("def")]),5), (e:unknown)=>e instanceof WebhookBodyError&&e.status===413);
  await assert.rejects(readBoundedWebhookBody(fixture([enc.encode("a")],new Headers({"content-length":"100"})),5),(e:unknown)=>e instanceof WebhookBodyError&&e.status===413);
  const utf=enc.encode("أ");
  assert.equal(await readBoundedWebhookBody(fixture([utf.slice(0,1),utf.slice(1)]),2),"أ");
  await assert.rejects(readBoundedWebhookBody(fixture([new Uint8Array([255])])),(e:unknown)=>e instanceof WebhookBodyError&&e.status===400);
});
test("SMS validation preserves leading zeroes and rejects invalid shapes",()=>{
  const good={user:{phone:"966512345678"},sms:{otp:"012345"}};
  assert.deepEqual(parseSmsHookPayload(JSON.stringify(good)),{phone:"+966512345678",otp:"012345"});
  for(const bad of [null,{}, {user:{phone:123},sms:{otp:"012345"}},{user:{phone:"966512345678"},sms:{otp:123456}},{user:{phone:"966512345678"},sms:{otp:"abcdef"}}]) assert.equal(parseSmsHookPayload(JSON.stringify(bad)),null);
  assert.equal(parseSmsHookPayload("{"),null);
});
test("webhook signature rejects tampering, expired and missing headers",()=>{
  const body='{"fixture":true}',id="msg-fixture",key=Buffer.alloc(32,7),secret="v1,whsec_"+key.toString("base64");
  const signed=(time:number)=>{const t=String(time);return new Headers({"webhook-id":id,"webhook-timestamp":t,"webhook-signature":"v1,"+createHmac("sha256",key).update(id+"."+t+"."+body).digest("base64")});};
  const now=Math.floor(Date.now()/1000);
  assert.equal(verifyStandardWebhook(body,signed(now),secret),true);
  assert.equal(verifyStandardWebhook(body+" ",signed(now),secret),false);
  assert.equal(verifyStandardWebhook(body,signed(now-600),secret),false);
  assert.equal(verifyStandardWebhook(body,new Headers(),secret),false);
});
