import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiRateLimit, checkRateLimit } from "@/lib/rate-limit";
import { isSubscriptionInGoodStanding } from "@/lib/subscription-limits";
import { CheckoutItemError, resolveCheckoutItems } from "@/lib/checkout-pricing";
import { normalizeCity, readBastahCoverage } from "@/lib/shipping/bastah-cities";
import { resolveStoreShipping } from "@/lib/shipping/service";
import { getBasitaShippingFee } from "@/lib/platform-settings";
import { guestDeliveryPreviewSchema, zoneDeliveryPreview, type GuestDeliveryPreview } from "@/lib/guest-delivery-preview";

const headers = { "Cache-Control": "private, no-store" };
const result = (data: GuestDeliveryPreview) => NextResponse.json(data, { headers });
const problem = (error: string, status: number) => NextResponse.json({ error }, { status, headers });

export async function POST(req: NextRequest) {
  if (process.env.GUEST_CHECKOUT_ENABLED !== "true" || !apiRateLimit) return problem("unavailable", 503);
  if (req.headers.get("origin") !== req.nextUrl.origin) return problem("invalid_origin", 403);
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
    const limit = await checkRateLimit(apiRateLimit, "guest-delivery:" + ip);
    if (!limit.allowed) return problem("rate_limited", 429);

    const parsed = guestDeliveryPreviewSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return problem("invalid_details", 400);
    const { storeId, city, region, items } = parsed.data;

    const store = await prisma.store.findUnique({
      where: { id: storeId },
      select: { status: true, city: true, pickupEnabled: true, latitude: true, longitude: true,
        subscription: { select: { status: true, bankTransferEnabled: true, bankTransferIban: true, bankTransferAccountHolder: true, bankTransferBankName: true } },
      },
    });
    if (!store?.subscription || store.status !== "ACTIVE" || !isSubscriptionInGoodStanding(store.subscription.status)) {
      return problem("stall_unavailable", 404);
    }
    const pickup = !!(store.pickupEnabled && store.latitude != null && store.longitude != null &&
      store.subscription.bankTransferEnabled && store.subscription.bankTransferIban &&
      store.subscription.bankTransferAccountHolder && store.subscription.bankTransferBankName);
    const { resolved } = await resolveCheckoutItems(storeId, items);
    if (!resolved.some(item => item.requiresShipping)) return result({ status: "not_required", pickup });
    const provider = await resolveStoreShipping(storeId).catch(() => null);
    // Intentionally no carrier calls, shipping logs, customer data or order/session creation.
    if (provider) {
      const credentials = provider.credentials;
      const local = credentials.bastahLocal === "true";
      if (provider.carrier !== "CUSTOM" || credentials.baseUrl) return result({ status: "confirm_at_checkout", pickup });

      let flat = Number(credentials.flatFee), perKg = Number(credentials.perKgFee);
      if (local) {
        if (!store.city || normalizeCity(store.city) !== normalizeCity(city)) return result({ status: "unavailable", pickup });
        const coverage = await readBastahCoverage(city);
        if (!coverage.city?.isActive || !coverage.hasCourier) return result({ status: "unavailable", pickup });
        flat = coverage.city.flatFee;
        perKg = coverage.city.perKgFee;
      }
      if (!Number.isFinite(flat) || !Number.isFinite(perKg)) return result({ status: "confirm_at_checkout", pickup });
      const weight = resolved.reduce((sum, item) => sum + (item.weight ?? 0.5) * item.quantity, 0);
      const shippingCost = Math.round((flat + perKg * weight) * 100) / 100 + (local ? 0 : await getBasitaShippingFee());
      return result({ status: "available", pickup, shippingCost });
    }
    const zones = await prisma.shippingZone.findMany({ where: { storeId, isActive: true } });
    const subtotal = resolved.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    return result({ ...zoneDeliveryPreview(zones, city, region, subtotal), pickup });
  } catch (error) {
    if (error instanceof CheckoutItemError) return problem("items_unavailable", error.status);
    console.error("[guest-delivery-preview]", error);
    return problem("unable_to_check", 503);
  }
}
