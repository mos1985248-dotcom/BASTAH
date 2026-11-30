import assert from "node:assert/strict";
import test from "node:test";
import { enforceCriticalLimit } from "../../lib/critical-rate-limit";

test("critical production operations deny unavailable quota enforcement",async()=>{
 assert.equal((await enforceCriticalLimit(null,"fixture",true)).unavailable,true);
 for(const limiter of [
  {limit:async()=>{throw new Error("fixture outage")}},
  {limit:async()=>({success:true,remaining:0,reset:0,reason:"timeout"})}
 ]) {
   const decision=await enforceCriticalLimit(limiter,"fixture",true);
   assert.equal(decision.allowed,false);
   assert.equal(decision.unavailable,true);
 }
});
test("normal quotas remain unchanged and missing local development config is allowed",async()=>{
 const allow={limit:async()=>({success:true,remaining:4,reset:123})};
 const deny={limit:async()=>({success:false,remaining:0,reset:123})};
 assert.deepEqual(await enforceCriticalLimit(allow,"fixture",true),{allowed:true,remaining:4,resetAt:123});
 assert.deepEqual(await enforceCriticalLimit(deny,"fixture",true),{allowed:false,remaining:0,resetAt:123});
 assert.equal((await enforceCriticalLimit(null,"fixture",false)).allowed,true);
});
