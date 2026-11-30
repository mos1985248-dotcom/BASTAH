import assert from "node:assert/strict";
import {test} from "node:test";
import {randomUUID} from "node:crypto";
import {prisma} from "../../lib/prisma";
import {couponStores,resolveFeature} from "../../lib/entitlements";
test("batched coupon visibility matches existing authorization rules in isolated DB",async()=>{
 const url=new URL(process.env.DATABASE_URL??"postgres://localhost");
 assert.ok(["localhost","127.0.0.1"].includes(url.hostname)&&url.pathname==="/dashboard_test");
 const now=new Date("2026-11-30T12:00:00Z"), ids:string[]=[],users:string[]=[];
 const prefix="coupon-check-"+randomUUID();
 const create=async(plan:"FREE"|"STARTER"|"GROWTH"|"PRO")=>{
 const user=await prisma.user.create({data:{name:prefix,role:"SELLER",store:{create:{slug:prefix+"-"+plan,nameAr:prefix,subscription:{create:{plan}}}}},include:{store:true}});
 users.push(user.id);ids.push(user.store!.id);return user.store!.id;};
 const compare=async()=>{const expected:string[]=[];for(const id of ids)if((await resolveFeature(prisma,id,"coupons",now)).allowed)expected.push(id);assert.deepEqual(await couponStores([...ids,"missing",ids[0]],prisma,now),expected);};
 try {
 const free=await create("FREE"),starter=await create("STARTER"),growth=await create("GROWTH"),pro=await create("PRO");
 await compare();
 await prisma.platformFeature.create({data:{key:"coupons",label:"coupons",plans:{create:{plan:"FREE",enabled:true}}}});await compare();
 await prisma.storeFeatureOverride.create({data:{storeId:starter,featureKey:"coupons",enabled:false,startsAt:new Date("2026-01-01")}});await compare();
 await prisma.storeSubscription.update({where:{storeId:growth},data:{endDate:new Date("2026-11-01")}});await compare();
 await prisma.store.update({where:{id:pro},data:{status:"SUSPENDED"}});await compare();
 await prisma.platformFeature.update({where:{key:"coupons"},data:{enabled:false}});await compare();
 await prisma.platformFeature.update({where:{key:"coupons"},data:{enabled:true}});
 await prisma.storeFeatureOverride.update({where:{storeId_featureKey:{storeId:starter,featureKey:"coupons"}},data:{endsAt:now}});await compare();
 assert.deepEqual(await couponStores([]),[]);
 }finally{await prisma.platformFeature.deleteMany({where:{key:"coupons"}});await prisma.store.deleteMany({where:{id:{in:ids}}});await prisma.user.deleteMany({where:{id:{in:users}}});await prisma.$disconnect();}
});
