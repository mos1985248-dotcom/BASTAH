import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { publicCategoryName } from "@/src/config/site";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true, parentId: null },
      select: { id: true, nameAr: true, nameEn: true, slug: true, image: true },
      orderBy: [{ sortOrder: "asc" }, { nameAr: "asc" }],
    });
    return NextResponse.json({ categories: categories.map(category => ({ ...category, nameAr: publicCategoryName(category.slug, category.nameAr) })) }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } });
  } catch (error) {
    console.error("[GET /api/categories]", error);
    return NextResponse.json({ error: "تعذّر تحميل فئات السوق" }, { status: 500 });
  }
}
