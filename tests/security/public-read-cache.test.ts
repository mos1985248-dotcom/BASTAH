import test from "node:test";
import assert from "node:assert/strict";
import { PublicReadCache } from "../../lib/public-read-cache";

test("public cache coalesces concurrent reads and never serves expired results", async () => {
  let now=0,calls=0;
  const cache=new PublicReadCache<number>(2,5000,()=>now);
  const load=async()=>++calls;
  assert.deepEqual(await Promise.all([cache.get("a",load),cache.get("a",load)]),[1,1]);
  now=4999; assert.equal(await cache.get("a",load),1);
  now=5000; assert.equal(await cache.get("a",load),2);
});
test("cache bounds keys and never retains failed or slow-expired loads", async () => {
  let now=0;
  const cache=new PublicReadCache<number>(1,5000,()=>now);
  await assert.rejects(cache.get("a",async()=>{throw Error("fixture")}));
  assert.equal(await cache.get("a",async()=>1),1);
  assert.equal(await cache.get("b",async()=>2),2);
  assert.equal(await cache.get("a",async()=>3),3);
  now=5000;
  assert.equal(await cache.get("a",async()=>{now=10001;return 4;}),4);
  assert.equal(await cache.get("a",async()=>5),5);
});
