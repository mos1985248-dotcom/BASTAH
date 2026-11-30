import assert from "node:assert/strict";
import test from "node:test";
import { allowsApiRequest } from "../../lib/browser-request-integrity";
const origin="https://bastah-three.vercel.app";
const allowed=(method:string,path:string,headers:Record<string,string>={})=>allowsApiRequest(method,path,origin,new Headers(headers));
test("same origin shopping and merchant requests retain existing behavior",()=>{
 for(const path of ["/api/cart","/api/checkout","/api/checkout/preview","/api/orders/order-test/verify-payment","/api/orders/order-test/bank-transfer-proof","/api/guest-checkout/confirm","/api/auth/sync","/api/ai/chat","/api/daftari/cash","/api/admin/settings"]){
   assert.equal(allowed("POST",path,{origin,cookie:"session=fixture","sec-fetch-site":"same-origin"}),true);
   assert.equal(allowed("POST",path,{origin,"sec-fetch-site":"same-origin"}),true);
   assert.equal(allowed("POST",path,{cookie:"session=fixture",referer:origin+"/checkout"}),true);
 }
 assert.equal(allowed("PATCH","/api/orders/fixture",{origin}),true);
 assert.equal(allowed("DELETE","/api/cart",{origin}),true);
});
test("reject foreign browser writes, including same-site sibling and opaque origins",()=>{
 for(const path of ["/api/cart","/api/checkout","/api/orders/fixture","/api/auth/sync","/api/daftari/cash"]){
  for(const method of ["POST","PUT","PATCH","DELETE"]){
   assert.equal(allowed(method,path,{origin:"https://untrusted.invalid",cookie:"session=fixture"}),false);
   assert.equal(allowed(method,path,{"sec-fetch-site":"same-site"}),false);
   assert.equal(allowed(method,path,{"sec-fetch-site":"cross-site"}),false);
   assert.equal(allowed(method,path,{origin:"null"}),false);
   assert.equal(allowed(method,path,{cookie:"session=fixture"}),false);
   assert.equal(allowed(method,path,{cookie:"session=fixture",referer:"https://untrusted.invalid/"}),false);
  }
 }
});
test("cookie-free service callbacks and read-only returns remain unaffected",()=>{
 for(const path of ["/api/payments/moyasar/webhook","/api/auth/sms-hook","/api/cron/guest-payments"]){
  assert.equal(allowed("POST",path),true);
 }
 assert.equal(allowed("GET","/api/products",{origin:"https://other.invalid","sec-fetch-site":"cross-site"}),true);
 assert.equal(allowed("GET","/checkout/success",{"sec-fetch-site":"cross-site"}),true);
 assert.equal(allowed("OPTIONS","/api/cart"),true);
 assert.equal(allowed("POST","/checkout",{origin}),true);
});
test("custom domains permit only their own exact origin",()=>{
 const host="https://merchant.example.test";
 assert.equal(allowsApiRequest("POST","/api/cart",host,new Headers({origin:host,cookie:"session=fixture"})),true);
 assert.equal(allowsApiRequest("POST","/api/cart",host,new Headers({origin})),false);
});
