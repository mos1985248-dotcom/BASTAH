// app/api/dashboard/summary/route.ts
// ⚠️ Endpoint جديد بالكامل، إضافي فقط — يُجمِّع بيانات حقيقية من Order،
// Product، وStoreAnalytics (المُفعَّل حديثاً). نفس نمط
// /api/admin/analytics تماماً لكن بنطاق متجر التاجر الحالي فقط.

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser, AuthError } from "@/lib/auth";

function pctChange(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}

export async function GET() {
  try {
    const user = await requireUser();
    if (!user.store) {
      return NextResponse.json({ error: "لا يوجد متجر مرتبط بحسابك" }, { status: 403 });
    }
    const storeId = user.store.id;

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const days30Ago = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const days60Ago = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    // One bounded, parameterized database read for all KPI aggregates.
    const [metrics] = await prisma.$queryRaw<Array<{
      salesNow: number; salesPrev: number; ordersNow: number; ordersPrev: number;
      productsNow: number; productsPrev: number; visitsNow: number; visitsPrev: number;
      avgRating: number; totalReviews: number;
    }>>`
      SELECT o."salesNow", o."salesPrev", o."ordersNow", o."ordersPrev",
             p."productsNow", p."productsPrev", v."visitsNow", v."visitsPrev",
             s."avgRating", s."totalReviews"
      FROM stores s
      CROSS JOIN LATERAL (
        SELECT COALESCE(SUM(total) FILTER (WHERE "paymentStatus" = 'PAID' AND "createdAt" >= ${monthStart}), 0)::float8 AS "salesNow",
               COALESCE(SUM(total) FILTER (WHERE "paymentStatus" = 'PAID' AND "createdAt" < ${monthStart}), 0)::float8 AS "salesPrev",
               COUNT(*) FILTER (WHERE "createdAt" >= ${monthStart})::int AS "ordersNow",
               COUNT(*) FILTER (WHERE "createdAt" < ${monthStart})::int AS "ordersPrev"
        FROM orders WHERE "storeId" = s.id AND "createdAt" >= ${lastMonthStart}
      ) o
      CROSS JOIN LATERAL (
        SELECT COUNT(*)::int AS "productsNow",
               COUNT(*) FILTER (WHERE "createdAt" < ${days30Ago})::int AS "productsPrev"
        FROM products WHERE "storeId" = s.id AND status = 'ACTIVE'
      ) p
      CROSS JOIN LATERAL (
        SELECT COALESCE(SUM(visits) FILTER (WHERE date >= ${days30Ago}), 0)::int AS "visitsNow",
               COALESCE(SUM(visits) FILTER (WHERE date < ${days30Ago}), 0)::int AS "visitsPrev"
        FROM store_analytics WHERE "storeId" = s.id AND date >= ${days60Ago}
      ) v
      WHERE s.id = ${storeId}
    `;
    if (!metrics) return NextResponse.json({ error: "البسطة غير موجودة" }, { status: 404 });
    const recentOrdersRaw = await prisma.order.findMany({
      where: { storeId },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true, orderNumber: true, status: true, paymentStatus: true, total: true, createdAt: true,
        buyer: { select: { name: true } },
        items: { select: { nameAr: true }, take: 1 },
      },
    });
    const last7DaysOrders = await prisma.$queryRaw<Array<{ date: string; total: number }>>`
      SELECT to_char("createdAt", 'YYYY-MM-DD') AS date, SUM(total)::float8 AS total
      FROM orders WHERE "storeId" = ${storeId} AND "paymentStatus" = 'PAID'
        AND "createdAt" >= ${sevenDaysAgo}
      GROUP BY 1
    `;

    // تجميع مبيعات آخر 7 أيام يومياً — للرسم البياني
    const dailySales: Record<string, number> = {};
    for (let i = 0; i < 7; i++) {
      const d = new Date(sevenDaysAgo);
      d.setDate(d.getDate() + i);
      dailySales[d.toISOString().slice(0, 10)] = 0;
    }
    for (const o of last7DaysOrders) {
      const key = o.date;
      if (key in dailySales) dailySales[key] += o.total;
    }

    return NextResponse.json({
      totalSales: { value: metrics.salesNow, changePct: pctChange(metrics.salesNow, metrics.salesPrev) },
      totalOrders: { value: metrics.ordersNow, changePct: pctChange(metrics.ordersNow, metrics.ordersPrev) },
      totalProducts: { value: metrics.productsNow, changePct: pctChange(metrics.productsNow, metrics.productsPrev) },
      totalVisitors: { value: metrics.visitsNow, changePct: pctChange(metrics.visitsNow, metrics.visitsPrev) },
      rating: { avg: metrics.avgRating, count: metrics.totalReviews },
      salesTrend: Object.entries(dailySales).map(([date, total]) => ({ date, total })),
      recentOrders: recentOrdersRaw,
    });
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error("[GET /api/dashboard/summary]", err);
    return NextResponse.json({ error: "حدث خطأ في جلب ملخص لوحة التحكم" }, { status: 500 });
  }
}
