import { NextResponse } from "next/server";
import { requireUser, AuthError } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const user = await requireUser();
    if (!user.store) return NextResponse.json({ error: "لا توجد بسطة مرتبطة بحسابك" }, { status: 403 });
    const store = await prisma.store.findFirst({
      where: { id: user.store.id, userId: user.id },
      select: { nameAr: true, nameEn: true, slug: true, shortDesc: true, logo: true, coverImage: true, whatsapp: true, city: true,
        latitude: true, longitude: true, pickupEnabled: true,
        publicInfo: { select: { storyAr: true, videoUrl: true, storyTags: true, workingHours: true, licenseNumber: true, deliveryPartner: true, paymentMethods: true, returnPolicyDays: true } },
        subscription: { select: { plan: true, status: true } } },
    });
    if (!store) return NextResponse.json({ error: "البسطة غير موجودة" }, { status: 404 });
    return NextResponse.json({ store }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof AuthError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("[GET /api/dashboard/store]", error);
    return NextResponse.json({ error: "تعذّر تحميل بيانات بسطتك" }, { status: 503 });
  }
}
