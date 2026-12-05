import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";

const rows = [
  { slug:"تمور-القصيم-6iy7y", shortDesc:"بسطة تجريبية · تمور ومذاقات النخلة" },
  { slug:"فن-القهوة-9kirg", shortDesc:"بسطة تجريبية · القهوة وأدوات الضيافة" },
  { slug:"متجر-نكهة-البيت-vnlhm", shortDesc:"بسطة تجريبية · مخبوزات ساعة الشاي" },
  { slug:"متجر-جنى-d9lg1", shortDesc:"بسطة تجريبية · منسوجات وسلال للبيت" },
];

test("public store API returns reviewed English bios without replacing Arabic source data", async (t) => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "prisma");
  Object.defineProperty(globalThis,"prisma",{ configurable:true,writable:true,
    value:{store:{findMany:async()=>rows,count:async()=>rows.length}},
  });
  t.after(()=>{if(previous)Object.defineProperty(globalThis,"prisma",previous);else Reflect.deleteProperty(globalThis,"prisma");});
  const { GET } = await import("../../app/api/stores/route");
  const query = "http://localhost/api/stores?limit=5&city=Riyadh";
  const en = await GET(new NextRequest(query+"&locale=en"));
  assert.equal(en.status,200);
  const result = await en.json();
  assert.deepEqual(result.stores.map((store: {shortDescEn:string}) => store.shortDescEn),[
    "Dates and flavours of the date palm.",
    "Coffee and pieces for serving guests.",
    "Baked treats for teatime.",
    "Textiles and baskets for the home.",
  ]);
  assert.deepEqual(result.stores.map(({shortDesc}:{shortDesc:string})=>shortDesc),rows.map(row=>row.shortDesc));
  const ar = await GET(new NextRequest(query));
  assert.equal(ar.status,200);
  assert.deepEqual((await ar.json()).stores,rows);
});
