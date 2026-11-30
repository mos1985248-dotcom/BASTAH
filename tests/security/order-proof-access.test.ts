import assert from "node:assert/strict";
import test from "node:test";
import { canReadRegisteredProof, registeredProofUrl } from "../../lib/order-proof-access";

const key = "b25af6be-b5d7-4a42-812f-cd37cae20756";
const order = {id:"order-test",buyerId:"merchant-buyer",store:{userId:"merchant-owner"},bankTransferProofUrl:registeredProofUrl("order-test",key)};
test("private receipt permits only its buyer, owner or administrators",()=>{
  for (const role of ["BUYER","SELLER"]) {
    assert.equal(canReadRegisteredProof({id:"merchant-buyer",role},order,key),true);
    assert.equal(canReadRegisteredProof({id:"merchant-owner",role},order,key),true);
    assert.equal(canReadRegisteredProof({id:"unrelated",role},order,key),false);
  }
  for (const role of ["ADMIN","SUPER_ADMIN"]) assert.equal(canReadRegisteredProof({id:"staff",role},order,key),true);
});
test("receipt key must be canonical and bound to the stored order",()=>{
  const user={id:"merchant-buyer",role:"SELLER"};
  assert.equal(canReadRegisteredProof(user,order,"../secret"),false);
  assert.equal(canReadRegisteredProof(user,order,"b25af6be-b5d7-4a42-812f-cd37cae20757"),false);
  assert.equal(canReadRegisteredProof(user,{...order,id:"other-order"},key),false);
  assert.equal(canReadRegisteredProof(user,{...order,bankTransferProofUrl:null},key),false);
  const guest={...order,id:"guest_fixture",bankTransferProofUrl:registeredProofUrl("guest_fixture",key)};
  assert.equal(canReadRegisteredProof(user,guest,key),false);
});
