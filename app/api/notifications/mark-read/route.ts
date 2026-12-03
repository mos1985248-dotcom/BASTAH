// app/api/notifications/mark-read/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser, AuthError } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body: unknown = await req.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
    }
    const values = (body as Record<string, unknown>).ids;
    if ("ids" in body && (!Array.isArray(values) || values.length > 50 || values.some(id => typeof id !== "string" || id.length > 128))) {
      return NextResponse.json({ error: "معرّفات الإشعارات غير صالحة" }, { status: 400 });
    }
    // ids: string[] → علِّم محددة. غير موجود → علِّم الكل
    const ids: string[] | undefined = Array.isArray(values) ? values : undefined;

    await prisma.notification.updateMany({
      where: {
        userId: user.id,
        isRead: false,
        ...(ids ? { id: { in: ids } } : {}),
      },
      data: { isRead: true, readAt: new Date() },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: err.status });
    return NextResponse.json({ error: "حدث خطأ" }, { status: 500 });
  }
}
