// lib/order-bank-transfer.ts
// المشتري يرفع إثبات تحويل بنكي على طلب دفعه بطريقة BANK_TRANSFER —
// لا يُفعّل الطلب بنفسه، فقط يسجّل الإثبات لمراجعة التاجر (أو الإدارة
// إشرافياً لو ما أكّد التاجر أو اشتكى المشتري — لها نفس صلاحية البائع
// على هذا الطلب، راجع getOrderWithAccessCheck).

import crypto from "crypto";
import { ORDER_PROOF_BUCKET, registeredProofUrl } from "./order-proof-access";
import sharp from "sharp";
import { prisma } from "./prisma";
import { getSupabaseAdminClient } from "./supabase-admin";
import { validateImageBuffer, ImageValidationError } from "./image-processing";

export class OrderBankTransferError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
    this.name = "OrderBankTransferError";
  }
}

export async function submitOrderBankTransferProof(params: {
  orderId: string;
  buyerId: string;
  referenceNumber: string;
  proofImageBuffer: Buffer; // إلزامية هنا (بعكس التحويل البنكي للاشتراك) — إثبات الدفع للطلب أهم من رقم مرجعي وحده لتفادي نزاعات المبلغ/التوقيت
}) {
  const { orderId, buyerId, referenceNumber, proofImageBuffer } = params;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, buyerId: true, paymentMethod: true, paymentStatus: true, status: true, storeId: true, bankTransferSubmittedAt: true },
  });

  if (!order || order.buyerId !== buyerId) {
    throw new OrderBankTransferError("الطلب غير موجود", 404);
  }
  if (order.paymentMethod !== "BANK_TRANSFER") {
    throw new OrderBankTransferError("هذا الطلب ليس بطريقة تحويل بنكي", 422);
  }
  if (order.paymentStatus !== "PENDING" || order.status !== "PENDING") {
    throw new OrderBankTransferError("تم تأكيد دفع هذا الطلب بالفعل", 409);
  }

  if (order.bankTransferSubmittedAt) throw new OrderBankTransferError("سبق رفع إيصال لهذا الطلب وهو بانتظار المراجعة", 409);

  try {
    await validateImageBuffer(proofImageBuffer);
  } catch (err) {
    if (err instanceof ImageValidationError) throw new OrderBankTransferError(err.message, 422);
    throw err;
  }

  const processed = await sharp(proofImageBuffer)
    .rotate()
    .resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 85 })
    .toBuffer();

  const key = crypto.randomUUID();
  const path = `${order.storeId}/${orderId}/${key}.webp`;
  const bucket = getSupabaseAdminClient().storage.from(ORDER_PROOF_BUCKET);
  const { error } = await bucket.upload(path, processed, { contentType: "image/webp", upsert: false });
  if (error) throw new OrderBankTransferError("تعذّر حفظ الإيصال", 502);

  const proofUrl = registeredProofUrl(orderId, key);
  // On an ambiguous database failure keep the private object: the update may
  // have committed. Remove only when the guard definitively rejected the write.
  const update = await prisma.order.updateMany({
    where: { id: orderId, buyerId, paymentMethod: "BANK_TRANSFER", status: "PENDING", paymentStatus: "PENDING", bankTransferSubmittedAt: null },
    data: { bankTransferReference: referenceNumber, bankTransferProofUrl: proofUrl, bankTransferSubmittedAt: new Date() },
  });
  if (update.count !== 1) {
    await bucket.remove([path]).catch(() => {});
    throw new OrderBankTransferError("سبق رفع الإيصال أو تغيّرت حالة الطلب", 409);
  }
  return prisma.order.findUniqueOrThrow({
    where: { id: orderId },
    select: { id: true, status: true, paymentStatus: true, bankTransferProofUrl: true, bankTransferSubmittedAt: true },
  });
}
