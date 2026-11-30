import { test } from "node:test";
import assert from "node:assert/strict";
import { isOnlinePayment, matchesOrderInvoice, verifiedInvoiceOutcome } from "../../lib/payment-integrity";
import type { MoyasarInvoice } from "../../lib/moyasar";

const order = { id:"order-test", storeId:"store-test", total: 123.45, moyasarTxnId:"invoice-test" };
const payment = { id:"payment-test", status:"paid", amount:12345, fee:0, currency:"SAR", refunded:0, captured:12345, invoice_id:"invoice-test" };
const invoice: MoyasarInvoice = { id:"invoice-test", status:"paid", amount:12345, currency:"SAR", url:"https://example.test", metadata:{orderId:order.id,storeId:order.storeId}, payments:[payment] };

test("invoice must match order, merchant, currency and exact minor units", () => {
  assert.equal(matchesOrderInvoice(invoice,order),true);
  for (const modified of [{...invoice,id:"other"},{...invoice,amount:1},{...invoice,currency:"USD"},{...invoice,metadata:{orderId:order.id,storeId:"other"}},{...invoice,metadata:null}]) assert.equal(matchesOrderInvoice(modified,order),false);
  assert.equal(matchesOrderInvoice(invoice,{...order,moyasarTxnId:null}),false);
});
test("payment confirmation requires a matching completed payment", () => {
  assert.equal(verifiedInvoiceOutcome(invoice),"paid");
  assert.equal(verifiedInvoiceOutcome({...invoice,payments:[]}),"initiated");
  for (const p of [{...payment,status:"failed"},{...payment,amount:1},{...payment,currency:"USD"},{...payment,invoice_id:"other"}]) assert.equal(verifiedInvoiceOutcome({...invoice,payments:[p]}),"initiated");
});
test("failed attempt does not close open invoice or cancel a paid invoice", () => {
  assert.equal(verifiedInvoiceOutcome({...invoice,status:"initiated",payments:[{...payment,status:"failed"}]}),"initiated");
  assert.equal(verifiedInvoiceOutcome({...invoice,status:"expired",payments:[payment]}),"initiated");
  assert.equal(verifiedInvoiceOutcome({...invoice,status:"expired",payments:[{...payment,status:"failed"}]}),"voided");
});
test("refund requires matching full amount", () => {
  assert.equal(verifiedInvoiceOutcome({...invoice,status:"refunded",payments:[{...payment,status:"refunded",refunded:12345}]}),"refunded");
  assert.equal(verifiedInvoiceOutcome({...invoice,status:"refunded",payments:[{...payment,status:"refunded",refunded:1}]}),"initiated");
});
test("all hosted card methods supported, COD and transfer unaffected", () => {
  for (const method of ["CREDIT_CARD","MADA","APPLE_PAY","STCPAY"]) assert.equal(isOnlinePayment(method),true);
  for (const method of ["BANK_TRANSFER","CASH_ON_DELIVERY"]) assert.equal(isOnlinePayment(method),false);
});
