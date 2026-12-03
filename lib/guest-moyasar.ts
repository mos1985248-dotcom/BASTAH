import { prisma } from "./prisma";
import { createMoyasarInvoice, fetchMoyasarInvoice, findMoyasarGuestInvoices, toHalalas, type MoyasarInvoice } from "./moyasar";
import { decryptSecret } from "./crypto";
import { releaseStock } from "./inventory";
import { createNotification } from "./notifications";
import { recordEvent } from "./analytics";
import { applyMoyasarPaymentStatus } from "./order-payment";

const creating = (id: string) => "guest-creating:" + id;
export class GuestPaymentError extends Error { constructor(message: string, public status = 409) { super(message); } }
export function validateGuestInvoice(invoice: MoyasarInvoice, orderId: string, storeId: string, total: number, expectedId?: string) {
  if (!/^[a-f0-9-]{36}$/i.test(invoice.id) || (expectedId && invoice.id !== expectedId) ||
      invoice.amount !== toHalalas(total) || invoice.currency !== "SAR" ||
      invoice.metadata?.orderId !== orderId || invoice.metadata?.storeId !== storeId) throw new GuestPaymentError("الفاتورة غير مطابقة للطلب", 502);
}
export function guestInvoiceOutcome(invoice: MoyasarInvoice): "paid" | "closed" | "pending" {
  const payments = invoice.payments ?? [];
  if (invoice.status === "paid" && payments.some(p => (p.status === "paid" || p.status === "captured") && p.amount === invoice.amount && p.currency === "SAR" && p.invoice_id === invoice.id)) return "paid";
  if (["expired", "canceled", "voided"].includes(invoice.status) && !payments.some(p => ["initiated","authorized","paid","captured","verified"].includes(p.status))) return "closed";
  return "pending";
}
function safeUrl(value: string) {
  const url = new URL(value);
  if (url.protocol !== "https:" || !(url.hostname === "moyasar.com" || url.hostname.endsWith(".moyasar.com")) || url.username || url.password) throw new GuestPaymentError("رابط الدفع غير صالح", 502);
  return url.toString();
}
export async function syncGuestInvoice(id: string, start: boolean, locale:"ar"|"en"="ar") {
  const order = await prisma.order.findUnique({ where: { id }, include: { items: true, store: { select: { nameAr: true, userId: true, subscription: { select: { merchantMoyasarSecretKeyEnc: true } } } } } });
  if (!order || !id.startsWith("guest_") || order.paymentMethod !== "CREDIT_CARD") throw new GuestPaymentError("الطلب غير متاح",404);
  if (order.paymentStatus === "PAID" && !start && order.moyasarTxnId && !order.moyasarTxnId.startsWith("guest-creating:")) {
    const enc = order.store.subscription?.merchantMoyasarSecretKeyEnc;
    if (!enc) throw new GuestPaymentError("تعذّر الوصول إلى حساب الدفع",503);
    const invoice = await fetchMoyasarInvoice(decryptSecret(enc),order.moyasarTxnId,AbortSignal.timeout(10000));
    validateGuestInvoice(invoice,id,order.storeId,order.total,order.moyasarTxnId);
    if (invoice.status === "refunded" && invoice.payments?.some(p => p.status === "refunded" && p.refunded === invoice.amount && p.amount === invoice.amount && p.currency === "SAR" && p.invoice_id === invoice.id)) {
      const result = await applyMoyasarPaymentStatus(id,"refunded");
      return { paymentStatus: result.paymentStatus };
    }
    return { paymentStatus: order.paymentStatus };
  }
  if (order.paymentStatus !== "PENDING" || order.status !== "PENDING") return { paymentStatus: order.paymentStatus };
  // A guest who never opened the gateway has no external invoice to pay.
  if (!order.moyasarTxnId && Date.now() - order.createdAt.getTime() >= 30*60*1000) {
    await prisma.$transaction(async tx => {
      const guard = await tx.order.updateMany({where:{id,moyasarTxnId:null,status:"PENDING",paymentStatus:"PENDING"},data:{status:"CANCELLED",paymentStatus:"FAILED",cancelledAt:new Date()}});
      if (!guard.count) return;
      await releaseStock(tx,order.items);
      await tx.orderStatusHistory.create({data:{orderId:id,status:"CANCELLED",note:"انتهت مهلة بدء الدفع — إعادة المخزون"}});
    });
    return {paymentStatus:(await prisma.order.findUniqueOrThrow({where:{id},select:{paymentStatus:true}})).paymentStatus};
  }
  const enc = order.store.subscription?.merchantMoyasarSecretKeyEnc;
  if (!enc) throw new GuestPaymentError("تعذّر الوصول إلى حساب الدفع",503);
  const secret = decryptSecret(enc);
  let invoice: MoyasarInvoice;
  const marker = creating(id);
  if (!order.moyasarTxnId) {
    if (!start || process.env.GUEST_MOYASAR_ENABLED !== "true") return { paymentStatus: order.paymentStatus };
    const base = process.env.NEXT_PUBLIC_APP_URL;
    if (!base || new URL(base).protocol !== "https:") throw new GuestPaymentError("إعدادات العودة من الدفع غير مكتملة",503);
    // Atomic claim. No second POST after an ambiguous network error.
    const claim = await prisma.order.updateMany({ where: { id, moyasarTxnId: null, status: "PENDING", paymentStatus: "PENDING" }, data: { moyasarTxnId: marker } });
    if (!claim.count) throw new GuestPaymentError("جارٍ تجهيز الفاتورة؛ تحقق مجددًا");
    const returnUrl = new URL((locale==="en"?"/en":"")+"/guest-order?id=" + encodeURIComponent(id), base);
    if (locale === "en") returnUrl.searchParams.set("paymentReturn", "1");
    invoice = await createMoyasarInvoice({ secretKey: secret, amountHalalas: toHalalas(order.total), description: (locale === "en" ? "Order " : "طلب ") + order.orderNumber + " - " + order.store.nameAr, successUrl: returnUrl.toString(), ...(locale === "en" ? { backUrl: returnUrl.toString() } : {}), expiresAt: new Date(Date.now()+30*60*1000), metadata: { orderId: id, storeId: order.storeId } });
    validateGuestInvoice(invoice,id,order.storeId,order.total);
    await prisma.order.updateMany({ where: { id, moyasarTxnId: marker }, data: { moyasarTxnId: invoice.id } });
  } else if (order.moyasarTxnId === marker) {
    const matches = await findMoyasarGuestInvoices(secret,id);
    if (matches.length !== 1) throw new GuestPaymentError("تعذّر حسم إنشاء الفاتورة؛ لا تكرر الطلب وتواصل مع الدعم",503);
    invoice = matches[0];
    validateGuestInvoice(invoice,id,order.storeId,order.total);
    await prisma.order.updateMany({ where: { id, moyasarTxnId: marker }, data: { moyasarTxnId: invoice.id } });
  } else {
    invoice = await fetchMoyasarInvoice(secret,order.moyasarTxnId,AbortSignal.timeout(10000));
    validateGuestInvoice(invoice,id,order.storeId,order.total,order.moyasarTxnId);
  }
  const outcome = guestInvoiceOutcome(invoice);
  if (outcome === "paid") {
    const changed = await prisma.$transaction(async tx => {
      const update = await tx.order.updateMany({ where: { id, status: "PENDING", paymentStatus: "PENDING", moyasarTxnId: invoice.id }, data: { status: "CONFIRMED", paymentStatus: "PAID", confirmedAt: new Date() } });
      if (!update.count) return false;
      await tx.orderStatusHistory.create({ data: { orderId:id, status:"CONFIRMED", note:"تم التحقق من دفع ميسر للزائر" } });
      return true;
    });
    if (changed) {
      await createNotification({ userId:order.store.userId,type:"ORDER",titleAr:"طلب زائر مدفوع",bodyAr:"طلب " + order.orderNumber + " بانتظار التجهيز",data:{orderId:id} }).catch(()=>{});
      await recordEvent({ type:"ORDER_PAID",storeId:order.storeId,orderId:id,amount:order.total }).catch(()=>{});
    }
    return { paymentStatus: (await prisma.order.findUniqueOrThrow({where:{id},select:{paymentStatus:true}})).paymentStatus };
  }
  if (outcome === "closed") {
    await prisma.$transaction(async tx => {
      const update = await tx.order.updateMany({ where:{id,status:"PENDING",paymentStatus:"PENDING",moyasarTxnId:invoice.id},data:{status:"CANCELLED",paymentStatus:"FAILED",cancelledAt:new Date()} });
      if (!update.count) return;
      await releaseStock(tx,order.items);
      await tx.orderStatusHistory.create({data:{orderId:id,status:"CANCELLED",note:"انتهت فاتورة ميسر دون دفع — إعادة المخزون"}});
    });
    return { paymentStatus: (await prisma.order.findUniqueOrThrow({where:{id},select:{paymentStatus:true}})).paymentStatus };
  }
  return { paymentStatus:"PENDING", ...(start && invoice.status === "initiated" ? { paymentUrl:safeUrl(invoice.url) } : {}) };
}
