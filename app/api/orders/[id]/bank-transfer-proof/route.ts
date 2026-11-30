// app/api/orders/[id]/bank-transfer-proof/route.ts
// multipart/form-data: { referenceNumber, file }
//
// خطوة تالية لطلب بطريقة BANK_TRANSFER — المشتري يسوّي التحويل فعلياً
// خارج المنصة، ثم يرجع يرفع رقم مرجعي + صورة إثبات هنا. لا يُفعّل الطلب
// بنفسه — التاجر (أو الإدارة إشرافياً) يراجع من لوحته ويؤكّد الطلب
// (PATCH /api/orders/[id] status=CONFIRMED) لتتحوّل paymentStatus تلقائياً PAID.

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";
import { ORDER_PROOF_BUCKET, canReadRegisteredProof } from "@/lib/order-proof-access";
import { requireUser, AuthError } from "@/lib/auth";
import { submitOrderBankTransferProof, OrderBankTransferError } from "@/lib/order-bank-transfer";
import { z } from "zod";

const bodySchema = z.object({
  referenceNumber: z.string().trim().min(3, "الرقم المرجعي قصير جداً").max(100),
});

export async function POST(req: NextRequest, { params: routeParams }: { params: Promise<{ id: string }> }) {
  const params = await routeParams;
  try {
    const user = await requireUser();

    const length = Number(req.headers.get("content-length") ?? 0);
    if (length > 4 * 1024 * 1024 + 65536) return NextResponse.json({error:"حجم الإيصال أكبر من 4 ميجابايت"},{status:413});
    const formData = await req.formData();
    const parsed = bodySchema.safeParse({ referenceNumber: formData.get("referenceNumber") });
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" }, { status: 400 });
    }

    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "صورة إثبات التحويل مطلوبة" }, { status: 400 });
    }
    if (file.size > 4 * 1024 * 1024) return NextResponse.json({error:"حجم الإيصال أكبر من 4 ميجابايت"},{status:413});
    const proofImageBuffer = Buffer.from(await file.arrayBuffer());

    const updated = await submitOrderBankTransferProof({
      orderId: params.id,
      buyerId: user.id,
      referenceNumber: parsed.data.referenceNumber,
      proofImageBuffer,
    });

    return NextResponse.json({ order: updated }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status });
    if (err instanceof OrderBankTransferError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error("[POST /api/orders/[id]/bank-transfer-proof]", err);
    return NextResponse.json({ error: "حدث خطأ غير متوقع" }, { status: 500 });
  }
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
  const deny = () => NextResponse.json({ error: "الإيصال غير متاح" }, { status: 404, headers });
  try {
    const user = await requireUser();
    const { id } = await params;
    const key = req.nextUrl.searchParams.get("key") ?? "";
    const order = await prisma.order.findUnique({ where: { id }, select: { id: true, buyerId: true, storeId: true, bankTransferProofUrl: true, store: { select: { userId: true } } } });
    if (!order || !canReadRegisteredProof(user, order, key)) return deny();
    const { data, error } = await getSupabaseAdminClient().storage.from(ORDER_PROOF_BUCKET).download(order.storeId + "/" + id + "/" + key + ".webp");
    if (error || !data) return deny();
    return new NextResponse(await data.arrayBuffer(), { headers: { ...headers, "Content-Type": "image/webp" } });
  } catch (err) {
    if (err instanceof AuthError) return deny();
    return NextResponse.json({ error: "تعذّر فتح الإيصال" }, { status: 503, headers });
  }
}
