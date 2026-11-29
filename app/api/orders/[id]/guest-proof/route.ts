import { NextRequest, NextResponse } from "next/server";
import { requireUser, AuthError } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";
import { guestOrderIdPattern } from "@/lib/guest-order-session";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const deny = () => NextResponse.json({ error: "الإيصال غير متاح" }, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  try {
    const user = await requireUser();
    const { id } = await params;
    const key = req.nextUrl.searchParams.get("key") ?? "";
    if (!guestOrderIdPattern.test(id) || !/^[a-f0-9-]{36}$/i.test(key)) return deny();
    const order = await prisma.order.findUnique({ where: { id }, select: { storeId: true, bankTransferProofUrl: true, store: { select: { userId: true } } } });
    if (!order || (order.store.userId !== user.id && user.role !== "ADMIN" && user.role !== "SUPER_ADMIN") ||
      order.bankTransferProofUrl !== "/api/orders/" + id + "/guest-proof?key=" + key) return deny();
    const { data, error } = await getSupabaseAdminClient().storage.from("bastah-order-proofs").download(order.storeId + "/" + id + "/" + key + ".webp");
    if (error || !data) return deny();
    return new NextResponse(await data.arrayBuffer(), { headers: { "Content-Type": "image/webp", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  } catch (error) { if (error instanceof AuthError) return deny(); return NextResponse.json({ error: "تعذّر فتح الإيصال" }, { status: 503 }); }
}
