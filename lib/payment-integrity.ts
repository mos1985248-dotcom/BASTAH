import type { MoyasarInvoice } from "./moyasar";

export function isOnlinePayment(method: string): boolean {
  return ["CREDIT_CARD", "MADA", "APPLE_PAY", "STCPAY"].includes(method);
}

export function matchesOrderInvoice(invoice: MoyasarInvoice, order: { id: string; storeId: string; total: number; moyasarTxnId: string | null }): boolean {
  return Boolean(order.moyasarTxnId && invoice.id === order.moyasarTxnId &&
    invoice.currency === "SAR" && Number.isSafeInteger(invoice.amount) &&
    invoice.amount === Math.round(order.total * 100) &&
    invoice.metadata?.orderId === order.id && invoice.metadata?.storeId === order.storeId);
}

export function verifiedInvoiceOutcome(invoice: MoyasarInvoice): "paid" | "refunded" | "voided" | "initiated" {
  const payments = invoice.payments ?? [];
  const matches = (p: NonNullable<MoyasarInvoice["payments"]>[number]) =>
    p.amount === invoice.amount && p.currency === "SAR" && p.invoice_id === invoice.id;
  if (invoice.status === "refunded" && payments.some(p => matches(p) && p.status === "refunded" && p.refunded === invoice.amount)) return "refunded";
  if (invoice.status === "paid" && payments.some(p => matches(p) && ["paid", "captured"].includes(p.status))) return "paid";
  if (["expired", "canceled", "voided"].includes(invoice.status) && !payments.some(p => ["initiated", "authorized", "paid", "captured", "verified"].includes(p.status))) return "voided";
  return "initiated";
}
