import { NextResponse } from "next/server";
import { listPublicCategories } from "@/lib/public-category-list";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ categories: await listPublicCategories() }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } });
  } catch (error) {
    console.error("[GET /api/categories]", error);
    return NextResponse.json({ error: "تعذّر تحميل فئات السوق" }, { status: 500 });
  }
}
