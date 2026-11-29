import { NextRequest, NextResponse } from "next/server";
import { randomUUID, createHash } from "node:crypto";
import { z } from "zod";
import sharp from "sharp";
import { prisma } from "@/lib/prisma";
import { guestBuyerId, guestOrderIdPattern, guestSession } from "@/lib/guest-order-session";
import { authRateLimit, checkRateLimit } from "@/lib/rate-limit";
import { validateImageBuffer, ImageValidationError } from "@/lib/image-processing";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";

export async function POST(req: NextRequest) {
  const respond = (error: string, status: number) => NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
  // Existing bank orders can still submit proof after the rollout flag is disabled.
  if (!authRateLimit) return respond("رفع الإيصال غير متاح مؤقتًا", 503);
  if (req.headers.get("origin") !== req.nextUrl.origin) return respond("طلب غير صالح", 403);
  const token = guestSession(req);
  if (!token) return respond("الطلب غير متاح", 404);
  try {
    const limit = await checkRateLimit(authRateLimit, "guest-proof:" + createHash("sha256").update(token).digest("hex"));
    if (!limit.allowed) return respond("محاولات كثيرة، حاول لاحقًا", 429);
    const length = Number(req.headers.get("content-length") ?? 0);
    if (length > 4 * 1024 * 1024 + 65536) return respond("حجم الإيصال أكبر من 4 ميجابايت", 413);
    const form = await req.formData();
    const parsed = z.object({ id: z.string().regex(guestOrderIdPattern), reference: z.string().trim().min(3).max(100) }).safeParse({ id: form.get("id"), reference: form.get("referenceNumber") });
    if (!parsed.success) return respond("بيانات الإيصال غير صالحة", 400);
    const buyerId = guestBuyerId(token);
    const order = await prisma.order.findFirst({ where: { id: parsed.data.id, buyerId }, select: { id: true, storeId: true, paymentMethod: true, paymentStatus: true, status: true, bankTransferSubmittedAt: true } });
    if (!order) return respond("الطلب غير متاح", 404);
    if (order.paymentMethod !== "BANK_TRANSFER" || order.paymentStatus !== "PENDING" || order.status !== "PENDING") return respond("لا يمكن رفع إيصال لهذا الطلب", 409);
    if (order.bankTransferSubmittedAt) return NextResponse.json({ submitted: true }, { headers: { "Cache-Control": "no-store" } });
    const file = form.get("file");
    if (!(file instanceof File) || file.size > 4 * 1024 * 1024) return respond("اختر صورة إيصال بحجم لا يتجاوز 4 ميجابايت", 400);
    const buffer = Buffer.from(await file.arrayBuffer());
    await validateImageBuffer(buffer);
    const processed = await sharp(buffer).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 88 }).toBuffer();
    const key = randomUUID();
    const path = order.storeId + "/" + order.id + "/" + key + ".webp";
    const bucket = getSupabaseAdminClient().storage.from("bastah-order-proofs");
    const { error } = await bucket.upload(path, processed, { contentType: "image/webp", upsert: false });
    if (error) return respond("تعذّر حفظ الإيصال، حاول لاحقًا", 502);
    try {
      const update = await prisma.order.updateMany({ where: { id: order.id, buyerId, paymentStatus: "PENDING", status: "PENDING", bankTransferSubmittedAt: null },
        data: { bankTransferReference: parsed.data.reference, bankTransferProofUrl: "/api/orders/" + order.id + "/guest-proof?key=" + key, bankTransferSubmittedAt: new Date() } });
      if (!update.count) { await bucket.remove([path]); return respond("تغيّرت حالة الطلب، حدّث الصفحة", 409); }
    } catch (err) { await bucket.remove([path]).catch(() => {}); throw err; }
    return NextResponse.json({ submitted: true }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof ImageValidationError) return respond(error.message, 422);
    console.error("[guest-proof]", error);
    return respond("تعذّر رفع الإيصال", 503);
  }
}
