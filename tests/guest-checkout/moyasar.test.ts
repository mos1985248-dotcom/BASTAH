import assert from "node:assert/strict";
import test from "node:test";
import { validateGuestInvoice, guestInvoiceOutcome } from "../../lib/guest-moyasar";
import type { MoyasarInvoice } from "../../lib/moyasar";
const invoice: MoyasarInvoice = { id:"12345678-1234-1234-1234-123456789012",status:"initiated",amount:1500,currency:"SAR",url:"https://invoice.moyasar.com/test",metadata:{orderId:"guest_test",storeId:"store_test"},payments:[] };
test("invoice identity, exact amount, currency and merchant metadata must match",()=>{
  assert.doesNotThrow(()=>validateGuestInvoice(invoice,"guest_test","store_test",15,invoice.id));
  for(const bad of [{...invoice,amount:1501},{...invoice,currency:"USD"},{...invoice,metadata:{orderId:"other",storeId:"store_test"}}]) assert.throws(()=>validateGuestInvoice(bad,"guest_test","store_test",15));
});
test("failed attempt does not cancel an open invoice",()=>{
  assert.equal(guestInvoiceOutcome({...invoice,payments:[{id:"p",status:"failed",amount:1500,currency:"SAR",fee:0,refunded:0,captured:0}]}),"pending");
  assert.equal(guestInvoiceOutcome({...invoice,status:"expired"}),"closed");
});
test("paid invoice requires matching captured or paid payment",()=>{
  const payment={id:"p",status:"paid",amount:1500,currency:"SAR",fee:0,refunded:0,captured:1500,invoice_id:invoice.id};
  assert.equal(guestInvoiceOutcome({...invoice,status:"paid",payments:[payment]}),"paid");
  assert.equal(guestInvoiceOutcome({...invoice,status:"paid",payments:[{...payment,amount:100}]}),"pending");
  assert.equal(guestInvoiceOutcome({...invoice,status:"expired",payments:[{...payment,status:"initiated"}]}),"pending");
});
