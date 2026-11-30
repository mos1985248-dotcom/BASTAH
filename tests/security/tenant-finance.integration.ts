import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { prisma } from "../../lib/prisma";
import { readPlatformSales } from "../../lib/daftari/platform-sales";

const db = new URL(process.env.DATABASE_URL ?? "postgres://localhost");
assert.ok(["127.0.0.1","localhost"].includes(db.hostname) && db.searchParams.get("schema") === "guest_fixture");

test("Daftari platform sales never combine separate merchant stores",async()=>{
  try {
    const a=await prisma.user.create({data:{name:"Tenant A",role:"SELLER"}});
    const b=await prisma.user.create({data:{name:"Tenant B",role:"SELLER"}});
    const first=await prisma.store.create({data:{userId:a.id,nameAr:"A",slug:"tenant-a-"+randomUUID()}});
    const second=await prisma.store.create({data:{userId:b.id,nameAr:"B",slug:"tenant-b-"+randomUUID()}});
    const deliveredAt=new Date("2026-01-15T12:00:00Z");
    for(const [store,buyer,total] of [[first,b,100],[second,a,900]] as const) {
      await prisma.order.create({data:{storeId:store.id,buyerId:buyer.id,orderNumber:"tenant-"+randomUUID(),status:"DELIVERED",paymentStatus:"PAID",paymentMethod:"CASH_ON_DELIVERY",subtotal:total,total,deliveredAt,shippingName:"Fixture",shippingPhone:"0500000000",shippingCity:"Riyadh",shippingAddress:"Fixture only"}});
    }
    const start=new Date("2026-01-01T00:00:00Z"),end=new Date("2026-02-01T00:00:00Z");
    const resultA=await readPlatformSales(prisma,first.id,start,end);
    const resultB=await readPlatformSales(prisma,second.id,start,end);
    assert.equal(resultA.netSales,100);assert.equal(resultA.deliveredOrders,1);
    assert.equal(resultB.netSales,900);assert.equal(resultB.deliveredOrders,1);
  } finally { await prisma.$disconnect(); }
});
