import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { prisma } from "../../lib/prisma";
import { encryptMoyasarSecret } from "../../lib/crypto";
import { POST as webhook } from "../../app/api/payments/moyasar/webhook/route";
import type { MoyasarInvoice } from "../../lib/moyasar";

const db = new URL(process.env.DATABASE_URL ?? "postgres://localhost");
assert.ok(["127.0.0.1", "localhost"].includes(db.hostname) && db.searchParams.get("schema") === "guest_fixture",
  "Run only against the disposable local guest_fixture schema");
process.env.MOYASAR_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64");

test("merchant buyer, authenticated webhook and stock transitions on disposable PostgreSQL", async t => {
  const buyer = await prisma.user.create({data:{name:"Merchant buyer fixture", role:"SELLER"}});
  const seller = await prisma.user.create({data:{name:"Merchant receiver fixture", role:"SELLER"}});
  await prisma.store.create({data:{userId:buyer.id,nameAr:"Buyer fixture store",slug:"buyer-"+randomUUID()}});
  const secret = "fixture-webhook-" + randomUUID();
  const store = await prisma.store.create({data:{userId:seller.id,nameAr:"Receiver fixture store",slug:"receiver-"+randomUUID(),
    subscription:{create:{merchantMoyasarSecretKeyEnc:encryptMoyasarSecret("sk_test_fixture"),merchantGatewayWebhookSecret:secret}}}});
  const product = await prisma.product.create({data:{storeId:store.id,nameAr:"Fixture product",slug:"p-"+randomUUID(),price:50,quantity:4,status:"ACTIVE"}});
  const invoiceId = randomUUID();
  const order = await prisma.order.create({data:{buyerId:buyer.id,storeId:store.id,orderNumber:"fixture-"+randomUUID(),
    paymentMethod:"CREDIT_CARD",moyasarTxnId:invoiceId,subtotal:50,total:50,shippingName:"Fixture",shippingPhone:"0500000000",
    shippingCity:"Riyadh",shippingAddress:"Fixture only",items:{create:{productId:product.id,nameAr:product.nameAr,price:50,quantity:1,total:50}}}});
  const payment = {id:randomUUID(),status:"paid",amount:5000,fee:0,currency:"SAR",refunded:0,captured:5000,invoice_id:invoiceId};
  const base: MoyasarInvoice = {id:invoiceId,status:"paid",amount:5000,currency:"SAR",url:"https://fixture.invalid",
    metadata:{orderId:order.id,storeId:store.id},payments:[payment]};
  let invoice = base;
  let calls = 0;
  t.mock.method(globalThis,"fetch",async (input: string | URL | Request, init?: RequestInit) => {
    assert.equal(String(input),"https://api.moyasar.com/v1/invoices/"+invoiceId);
    assert.equal(new Headers(init?.headers).get("authorization"),"Basic "+Buffer.from("sk_test_fixture:").toString("base64"));
    calls++;
    return Response.json(invoice);
  });
  const send = (id: string, token = secret, status = "paid") => webhook(new NextRequest("https://fixture.invalid/api/payments/moyasar/webhook",{
    method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({id,secret_token:token,type:"payment_"+status,data:{id:payment.id,invoice_id:invoiceId,status,amount:5000}})
  }));
  const current = () => prisma.order.findUniqueOrThrow({where:{id:order.id}});
  const quantity = async () => (await prisma.product.findUniqueOrThrow({where:{id:product.id}})).quantity;
  try {
    assert.equal((await send(randomUUID(),"wrong-token")).status,401);
    assert.equal(calls,0);
    const event = randomUUID();
    invoice = {...base,amount:100};
    assert.equal((await send(event)).status,409);
    assert.equal((await current()).paymentStatus,"PENDING");
    invoice = {...base,status:"initiated",payments:[{...payment,status:"failed"}]};
    assert.equal((await send(randomUUID(),secret,"failed")).status,200);
    assert.equal((await current()).paymentStatus,"PENDING");
    invoice = base;
    assert.equal((await send(event)).status,200); // failed event may safely retry
    assert.equal((await current()).paymentStatus,"PAID");
    const countAfterPaid = calls;
    assert.equal((await send(event)).status,200);
    assert.equal(calls,countAfterPaid);
    assert.equal(await quantity(),4);
    invoice = {...base,status:"expired",payments:[{...payment,status:"failed"}]};
    assert.equal((await send(randomUUID(),secret,"failed")).status,200);
    assert.equal((await current()).paymentStatus,"PAID");
    assert.equal(await quantity(),4);
    invoice = {...base,status:"refunded",payments:[{...payment,status:"refunded",refunded:5000}]};
    const refunds = await Promise.all([send(randomUUID(),secret,"refunded"),send(randomUUID(),secret,"refunded")]);
    assert.ok(refunds.every(r=>r.status===200));
    assert.equal((await current()).paymentStatus,"REFUNDED");
    assert.equal(await quantity(),5);
    invoice = base;
    assert.equal((await send(randomUUID())).status,200);
    assert.equal((await current()).paymentStatus,"REFUNDED");
    assert.equal(await quantity(),5);
    assert.equal((await prisma.user.findUniqueOrThrow({where:{id:buyer.id}})).role,"SELLER");
    assert.equal(await prisma.store.count({where:{userId:buyer.id}}),1);
  } finally {
    await prisma.$disconnect();
  }
});
