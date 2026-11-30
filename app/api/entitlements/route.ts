import { requireRole, authErrorResponse } from "@/lib/auth";
import { resolveFeatures } from "@/lib/entitlements";
import { prisma } from "@/lib/prisma";
import { featureCatalog } from "@/lib/feature-catalog";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireRole("SELLER");
    if (!user.store) return Response.json({ error: "لا يوجد متجر مرتبط بحسابك." }, { status: 403 });
    const storeId = user.store.id;
    const access = await resolveFeatures(prisma, storeId, Object.keys(featureCatalog));
    const rows = Object.entries(access).map(([key, decision]) => [
      key, { allowed: decision.allowed, requiredPlan: decision.requiredPlanName, reason: decision.reason },
    ]);
    return Response.json({ features: Object.fromEntries(rows) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) { return authErrorResponse(error); }
}
