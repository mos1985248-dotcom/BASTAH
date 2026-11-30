import test,{after} from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { prisma } from "../../lib/prisma";
import { readStoreCatalog } from "../../lib/store-catalog-read";
const u=new URL(process.env.DATABASE_URL??"postgres://invalid");
assert.equal(u.searchParams.get("schema"),"bastah_perf_fixture");
assert.ok((["127.0.0.1","localhost"].includes(u.hostname)&&u.pathname==="/perf_test") || (u.hostname==="db.ixahptcpxctcvsbypofe.supabase.co"&&u.username==="postgres") || (u.hostname.endsWith(".pooler.supabase.com")&&u.username==="postgres.ixahptcpxctcvsbypofe"));
test("store list matches Prisma, preserves sort, count and public visibility",async()=>{
 const {stores}=JSON.parse(readFileSync("tests/performance/fixture.json","utf8"));
 const storeId=stores[0].id;
 const where={storeId,status:"ACTIVE" as const,store:{status:"ACTIVE" as const,subscription:{status:{in:["ACTIVE","TRIAL","GRACE_PERIOD"] as ("ACTIVE"|"TRIAL"|"GRACE_PERIOD")[]}}}};
 const select={id:true,nameAr:true,nameEn:true,slug:true,mainImage:true,price:true,comparePrice:true,avgRating:true,totalReviews:true,totalSold:true,isHandmade:true,quantity:true,store:{select:{id:true,nameAr:true,slug:true,city:true}}} as const;
 for(const [sort,order] of [["popular",{totalSold:"desc"}],["newest",{createdAt:"desc"}],["price_asc",{price:"asc"}],["price_desc",{price:"desc"}],["rating",{avgRating:"desc"}]] as const){
   const expected=await prisma.product.findMany({where,select,orderBy:[order,{id:"desc"}],skip:3,take:3});
   const total=await prisma.product.count({where});
   assert.deepEqual(await readStoreCatalog(storeId,sort,2,3),{products:expected,total});
 }
 assert.deepEqual(await readStoreCatalog(storeId,"popular",1000,10),{products:[],total:await prisma.product.count({where})});
 const subscription=await prisma.storeSubscription.findUniqueOrThrow({where:{storeId}});
 try{
  await prisma.storeSubscription.update({where:{storeId},data:{status:"SUSPENDED"}});
  assert.deepEqual(await readStoreCatalog(storeId,"popular",1,10),{products:[],total:0});
 } finally {await prisma.storeSubscription.update({where:{storeId},data:{status:subscription.status}});}
});
after(async()=>prisma.$disconnect());
