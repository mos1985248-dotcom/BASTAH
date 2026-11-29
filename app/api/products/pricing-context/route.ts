import { requireStoreFeature } from "@/lib/feature-access";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { AuthError } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { VAT_RATE } from "@/lib/tax";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { storeId } = await requireStoreFeature("pricing");
    const subscription = await prisma.storeSubscription.findUnique({
      where: { storeId },
      select: { hasTaxNumber: true },
    });
    return NextResponse.json({
      vatRate: subscription?.hasTaxNumber ? String(VAT_RATE * 100) : "0",
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2024") {
      console.warn("[pricing] database connection pool busy", error.code);
      return NextResponse.json({ error: "الاتصال ببيانات التسعير مشغول مؤقتًا. أعد المحاولة." }, { status: 503, headers: { "Retry-After": "2", "Cache-Control": "no-store" } });
    }
    console.error("[GET /api/products/pricing-context]", error);
    return NextResponse.json({ error: "تعذّر تحميل إعداد الضريبة" }, { status: 500 });
  }
}
