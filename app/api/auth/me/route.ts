// app/api/auth/me/route.ts
// يرجع بيانات المستخدم الحالي + ملخص متجره إن وُجد.
// يُستخدم عند تحميل أي صفحة محمية لمعرفة "من المستخدم؟ هل له متجر؟".

import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { Prisma } from "@prisma/client";

export async function GET() {
  let user;
  try { user = await getCurrentUser(); }
  catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2024") return NextResponse.json({ error: "تعذّر التحقق من الجلسة مؤقتًا." }, { status: 503, headers: { "Cache-Control": "no-store" } });
    throw error;
  }

  if (!user) {
    return NextResponse.json({ error: "غير مسجّل الدخول" }, { status: 401 });
  }

  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      role: user.role,
      isVerified: user.isVerified,
      store: user.store, // { id, slug, status } أو null
    },
  });
}
