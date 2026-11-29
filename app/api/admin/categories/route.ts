import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole, authErrorResponse } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireRole("ADMIN", "SUPER_ADMIN");
    const categories = await prisma.category.findMany({
      where: { parentId: null },
      select: { id: true, nameAr: true, slug: true, isActive: true, sortOrder: true, _count: { select: { products: true } } },
      orderBy: [{ sortOrder: "asc" }, { nameAr: "asc" }],
    });
    return NextResponse.json({ categories }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return authErrorResponse(error); }
}

export async function POST(req: NextRequest) {
  try {
    await requireRole("ADMIN", "SUPER_ADMIN");
    const body = await req.json().catch(() => null);
    const nameAr = typeof body?.nameAr === "string" ? body.nameAr.trim() : "";
    const slug = typeof body?.slug === "string" ? body.slug.trim().toLowerCase() : "";
    if (nameAr.length < 2 || nameAr.length > 80 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 80) {
      return NextResponse.json({ error: "أدخل اسمًا صحيحًا ورمزًا إنجليزيًا للفئة (مثل coffee)." }, { status: 400 });
    }
    const last = await prisma.category.aggregate({ _max: { sortOrder: true } });
    const category = await prisma.category.create({ data: { nameAr, slug, sortOrder: (last._max.sortOrder ?? 0) + 1 } });
    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return NextResponse.json({ error: "رمز الفئة مستخدم بالفعل" }, { status: 409 });
    return authErrorResponse(error);
  }
}
