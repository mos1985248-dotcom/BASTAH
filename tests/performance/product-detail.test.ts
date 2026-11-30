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
  assert.ok(await getProductDetail(id,true));
  try {
    await prisma.product.update({where:{id},data:{status:"DRAFT"}});
    assert.equal(await getProductDetail(id,true),null);
    assert.ok(await getProductDetail(id));
  } finally { await prisma.product.update({where:{id},data:{status:existing.status}}); }
  const before=await prisma.analyticsEvent.count({where:{productId:id,type:"PRODUCT_VIEW"}});
  await recordProductView(id,existing.storeId,{utmSource:"perf-test"});
  const fresh=await prisma.product.findUniqueOrThrow({where:{id}});
  assert.equal(fresh.viewCount,existing.viewCount+1);
  assert.equal(fresh.quantity,existing.quantity);
  assert.equal(await prisma.analyticsEvent.count({where:{productId:id,type:"PRODUCT_VIEW"}}),before+1);
});
test("joined product response preserves nested images, variants, category and store profile", async () => {
  const fixture=JSON.parse(readFileSync("tests/performance/fixture.json","utf8"));
  const id=fixture.products[1];
  const original=await prisma.product.findUniqueOrThrow({where:{id}});
  // All records are created only inside the dedicated synthetic fixture schema.
  const category=await prisma.category.create({data:{nameAr:"فئة اختبار",slug:"perf-contract-"+Date.now()}});
  let imageId:string|undefined,variantId:string|undefined,profileId:string|undefined;
  try {
    await prisma.product.update({where:{id},data:{categoryId:category.id}});
    const image=await prisma.productImage.create({data:{
      productId:id,storagePath:"fixture/image.webp",thumbnailPath:"fixture/thumb.webp",
      url:"https://example.invalid/image.webp",thumbnailUrl:"https://example.invalid/thumb.webp",
      width:800,height:800,position:1,isCover:true
    }});
    imageId=image.id;
    const variant=await prisma.productVariant.create({data:{
      productId:id,nameAr:"حجم اختبار",options:[{name:"الحجم",value:"كبير"}],price:60,quantity:5
    }});
    variantId=variant.id;
    const profile=await prisma.storePublicInfo.findUnique({where:{storeId:original.storeId}});
    if(!profile)profileId=(await prisma.storePublicInfo.create({data:{storeId:original.storeId,storyAr:"قصة تجريبية"}})).id;
    const existing=await prisma.product.findUniqueOrThrow({where:{id},include:productDetailInclude});
    const {costPrice:ignored,...expected}=existing;
    assert.deepEqual(JSON.parse(JSON.stringify(await getProductDetail(id))),JSON.parse(JSON.stringify(expected)));
  } finally {
    if(imageId)await prisma.productImage.delete({where:{id:imageId}});
    if(variantId)await prisma.productVariant.delete({where:{id:variantId}});
    if(profileId)await prisma.storePublicInfo.delete({where:{id:profileId}});
    await prisma.product.update({where:{id},data:{categoryId:original.categoryId}});
    await prisma.category.delete({where:{id:category.id}});
  }
});
test("concurrent analytics batches retain each event and store attribution", async () => {
  const fixture=JSON.parse(readFileSync("tests/performance/fixture.json","utf8"));
  const first=await prisma.product.findUniqueOrThrow({where:{id:fixture.products[0]}});
  const second=await prisma.product.findUniqueOrThrow({where:{id:fixture.products[10]}});
  assert.notEqual(first.storeId,second.storeId);
  const source="perf-batch-"+Date.now();
  await Promise.all([
    ...Array.from({length:90},(_,i)=>recordProductView(first.id,first.storeId,{utmSource:source,utmCampaign:"a-"+i})),
    ...Array.from({length:45},(_,i)=>recordProductView(second.id,second.storeId,{utmSource:source,utmCampaign:"b-"+i})),
    recordProductView(first.id,second.storeId,{utmSource:source,utmCampaign:"wrong-store"}),
  ]);
  for(const [product,n] of [[first,90],[second,45]] as const){
    const actual=await prisma.product.findUniqueOrThrow({where:{id:product.id}});
    assert.equal(actual.viewCount,product.viewCount+n);
    assert.equal(actual.quantity,product.quantity);
    const rows=await prisma.analyticsEvent.findMany({where:{productId:product.id,utmSource:source,type:"PRODUCT_VIEW"},select:{storeId:true,utmCampaign:true}});
    assert.equal(rows.length,n);
    assert.ok(rows.every(row=>row.storeId===product.storeId));
    assert.equal(new Set(rows.map(row=>row.utmCampaign)).size,n);
    assert.ok(rows.every(row=>row.utmCampaign!=="wrong-store"));
  }
});
after(async()=>prisma.$disconnect());
