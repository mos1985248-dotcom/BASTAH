import test, { after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { prisma } from "../../lib/prisma";
import { getProductDetail, productDetailInclude, recordProductView } from "../../lib/product-detail-read";
// CI calls guard.mjs before invoking this integration test.
const u=new URL(process.env.DATABASE_URL??"postgres://invalid");
assert.equal(u.searchParams.get("schema"),"bastah_perf_fixture");
assert.ok((["127.0.0.1","localhost"].includes(u.hostname)&&u.pathname==="/perf_test") || (u.hostname==="db.ixahptcpxctcvsbypofe.supabase.co"&&u.username==="postgres") || (u.hostname.endsWith(".pooler.supabase.com")&&u.username==="postgres.ixahptcpxctcvsbypofe"));

test("joined product response matches existing Prisma contract and tracks views", async () => {
  const fixture=JSON.parse(readFileSync("tests/performance/fixture.json","utf8"));
  const id=fixture.products[0];
  const existing=await prisma.product.findUniqueOrThrow({where:{id},include:productDetailInclude});
  const {costPrice:ignored,...expected}=existing;
  const actual=await getProductDetail(id);
  assert.deepEqual(JSON.parse(JSON.stringify(actual)),JSON.parse(JSON.stringify(expected)));
  assert.equal(await getProductDetail("nonexistent-perf-product"),null);
  const before=await prisma.analyticsEvent.count({where:{productId:id,type:"PRODUCT_VIEW"}});
  await recordProductView(id,existing.storeId,{utmSource:"perf-test"});
  const fresh=await prisma.product.findUniqueOrThrow({where:{id}});
  assert.equal(fresh.viewCount,existing.viewCount+1);
  assert.equal(fresh.quantity,existing.quantity);
  assert.equal(await prisma.analyticsEvent.count({where:{productId:id,type:"PRODUCT_VIEW"}}),before+1);
});
after(async()=>prisma.$disconnect());
