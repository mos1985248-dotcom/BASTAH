import assert from "node:assert/strict";
import { test, after } from "node:test";
import { randomUUID } from "node:crypto";
import { prisma } from "../../lib/prisma";
import { readSellerProducts, sellerProductSelect } from "../../lib/seller-products-read";
const url = new URL(process.env.DATABASE_URL ?? "postgres://invalid");
assert.ok(["127.0.0.1", "localhost"].includes(url.hostname) && url.pathname === "/dashboard_test");
test("seller product read preserves variants and statuses and isolates stores", async () => {
  const prefix = "dashboard-" + randomUUID().slice(0, 8);
  const first = await prisma.user.create({data:{name:prefix,role:"SELLER",store:{create:{nameAr:prefix,slug:prefix+"-a"}}},include:{store:true}});
  const second = await prisma.user.create({data:{name:prefix,role:"SELLER",store:{create:{nameAr:prefix,slug:prefix+"-b"}}},include:{store:true}});
  try {
    const storeId = first.store!.id;
    for (const status of ["ACTIVE","DRAFT","ARCHIVED"] as const) {
      await prisma.product.create({data:{storeId,slug:status.toLowerCase(),nameAr:status,price:15,quantity:2,status,
        variants:{create:{nameAr:"حجم",options:[],quantity:2}}}});
    }
    await prisma.product.create({data:{storeId:second.store!.id,slug:"private",nameAr:"private",price:10}});
    const expected = await prisma.product.findMany({where:{storeId},select:sellerProductSelect,orderBy:[{createdAt:"desc"},{id:"desc"}]});
    assert.deepEqual(await readSellerProducts(prisma,storeId),expected);
    assert.equal((await readSellerProducts(prisma,second.store!.id)).length,1);
    assert.deepEqual(await readSellerProducts(prisma,"missing"),[]);
  } finally {
    await prisma.store.deleteMany({where:{id:{in:[first.store!.id,second.store!.id]}}});
    await prisma.user.deleteMany({where:{id:{in:[first.id,second.id]}}});
  }
});
after(async()=>prisma.$disconnect());
