import { z } from "zod";
import { checkoutBaseSchema } from "./validation";

export const guestDeliveryPreviewSchema = checkoutBaseSchema.pick({ storeId: true, items: true }).extend({
  city: z.string().trim().min(2).max(100),
  region: z.string().trim().min(2).max(100).optional(),
}).strict();

export type GuestDeliveryPreview = {
  status: "available" | "needs_region" | "unavailable" | "confirm_at_checkout" | "not_required";
  shippingCost?: number;
  pickup: boolean;
};

export type PreviewZone = { regions: string[]; isFree: boolean; minOrderAmt: number | null; price: number };

export function zoneDeliveryPreview(zones: PreviewZone[], city: string, region: string | undefined, subtotal: number) {
  const zone = zones.find(z => z.regions.includes(city) || (region !== undefined && z.regions.includes(region)));
  if (zone) return { status: "available", shippingCost: zone.isFree || (zone.minOrderAmt !== null && subtotal >= zone.minOrderAmt) ? 0 : zone.price } as const;
  return { status: !region && zones.length > 0 ? "needs_region" : "unavailable" } as const;
}
