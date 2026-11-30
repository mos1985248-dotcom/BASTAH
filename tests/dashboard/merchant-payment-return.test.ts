import {test} from "node:test";
import assert from "node:assert/strict";
import {merchantReturnUrls} from "../../lib/merchant-payment-return";
import {createMoyasarInvoice} from "../../lib/moyasar";
test("production callback uses deployed platform origin, not an outdated configured URL",()=>{assert.deepEqual(merchantReturnUrls("order123","https://old.example","production"),{successUrl:"https://bastah-three.vercel.app/orders/order123?justPaid=1",backUrl:"https://bastah-three.vercel.app/orders/order123?paymentReturn=1"});});
test("invoice request sends both return URLs",async()=>{const f=globalThis.fetch;const urls=merchantReturnUrls("order123",undefined,"production");globalThis.fetch=async(_resource,init)=>{const body=JSON.parse(String(init?.body));assert.equal(body.success_url,urls.successUrl);assert.equal(body.back_url,urls.backUrl);return Response.json({id:"fixture",success_url:body.success_url,back_url:body.back_url});};try{const invoice=await createMoyasarInvoice({secretKey:"sk_test_fixture",amountHalalas:5200,description:"fixture",...urls,metadata:{orderId:"order123"}});assert.equal(invoice.success_url,urls.successUrl);}finally{globalThis.fetch=f;}});
