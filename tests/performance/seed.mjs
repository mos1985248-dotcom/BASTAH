import "./guard.mjs";
import { PrismaClient } from "@prisma/client";
import { writeFileSync } from "node:fs";
const prisma = new PrismaClient();
async function main() {
  const stores = [];
  const products = [];
  for (let n = 0; n < 100; n++) {
    const suffix = String(n).padStart(3,"0");
    const user = await prisma.user.upsert({where:{email:"perf-"+suffix+"@example.invalid"},update:{},create:{name:"تاجر اختبار "+suffix,email:"perf-"+suffix+"@example.invalid",role:"SELLER",isActive:false}});
    const store = await prisma.store.upsert({where:{slug:"perf-fixture-"+suffix},update:{},create:{userId:user.id,nameAr:"بسطة اختبار "+suffix,slug:"perf-fixture-"+suffix,city:"الرياض",region:"الرياض",totalProducts:10,subscription:{create:{}}}});
    await prisma.product.createMany({data:Array.from({length:10},(_,i)=>({storeId:store.id,nameAr:"منتج اختبار "+suffix+"-"+i,slug:"perf-"+i,price:50,quantity:500,status:"ACTIVE"})),skipDuplicates:true});
    const rows = await prisma.product.findMany({where:{storeId:store.id,slug:{startsWith:"perf-"}},select:{id:true}});
    stores.push({id:store.id,slug:store.slug});
    products.push(...rows.map(p=>p.id));
  }
  writeFileSync("tests/performance/fixture.json",JSON.stringify({stores,products}));
  console.log("Synthetic fixtures:",stores.length,"stores,",products.length,"products");
}
main().catch(e=>{console.error("Fixture preparation failed:",e.code??e.name);process.exitCode=1;}).finally(()=>prisma.$disconnect());
