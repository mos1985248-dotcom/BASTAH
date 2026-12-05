// app/api/notifications/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser, AuthError } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const requestedLimit = Number(searchParams.get("limit") ?? 30);
    const limit = Number.isInteger(requestedLimit) && requestedLimit > 0 ? Math.min(requestedLimit, 50) : 30;

    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: limit,
        select: {
          id: true, type: true, titleAr: true, titleEn: true,
          bodyAr: true, bodyEn: true, data: true,
          isRead: true, readAt: true, createdAt: true,
        },
      }),
      prisma.notification.count({ where: { userId: user.id, isRead: false } }),
    ]);

    const key = (data: unknown, name: string) => {
      if (!data || typeof data !== "object" || Array.isArray(data)) return null;
      const value = (data as Record<string, unknown>)[name];
      return typeof value === "string" && value.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(value) ? value : null;
    };
    const orderIds = notifications.flatMap(({data}) => {
      const id = key(data, "orderId");
      return id ? [id] : [];
    });
    const orders = orderIds.length ? await prisma.order.findMany({
      where: { id: { in: orderIds }, OR: [{ buyerId: user.id }, { store: { userId: user.id } }] },
      select: { id: true, buyerId: true },
    }) : [];
    const orderIndex = new Map(orders.map(order => [order.id, order]));

    const entries = notifications.map(({ data, ...notification }) => {
      const order = orderIndex.get(key(data, "orderId") ?? "");
      const ticketId = key(data, "ticketId");
      const adminTicketId = ["ADMIN","SUPER_ADMIN"].includes(user.role) ? key(data,"supportIntakeTicketId") : null;
      const invoiceId = key(data, "subscriptionInvoiceId");
      const action = order
        ? { href: `${order.buyerId === user.id ? "/orders" : "/dashboard/orders"}/${order.id}`, label: "فتح الطلب" }
        : adminTicketId ? { href: `/admin?supportTicket=${adminTicketId}`, label: "فتح طلب الدعم" }
        : ticketId ? { href: `/dashboard/support?ticket=${ticketId}`, label: "فتح طلب الدعم" }
        : invoiceId ? { href: `/dashboard/subscription/invoices/${invoiceId}`, label: "فتح الفاتورة" }
        : key(data, "plan") || (data && typeof data === "object" && "subscriptionReminderForEndDate" in data)
          ? { href: "/dashboard/subscription", label: "عرض الاشتراك" }
          : null;
      return {
        ...notification,
        titleAr: notification.titleAr.replace(/\s*[!！]?\s*(?:🚚|📦|🎉|🛍️)\s*$/u, ""),
        bodyAr: ticketId ? "وصل رد جديد من الدعم. افتح الطلب للاطّلاع عليه." : notification.bodyAr,
        action,
      };
    });
    return NextResponse.json({ notifications: entries, unreadCount }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: "حدث خطأ" }, { status: 500 });
  }
}
