import assert from "node:assert/strict";
import test from "node:test";
import { availabilityPage } from "../../lib/catalog-availability";
import { isDemoStall } from "../../lib/demo-stalls";
import { listProductsQuerySchema } from "../../lib/validation";
import { guestDeliveryPreviewSchema, zoneDeliveryPreview } from "../../lib/guest-delivery-preview";

test("stocked products span pages without reordering within each group", () => {
  assert.deepEqual(availabilityPage(25, 0, 20), { availableTake: 20, unavailableSkip: 0, unavailableTake: 0 });
  assert.deepEqual(availabilityPage(25, 20, 20), { availableTake: 5, unavailableSkip: 0, unavailableTake: 15 });
  assert.deepEqual(availabilityPage(25, 40, 20), { availableTake: 0, unavailableSkip: 15, unavailableTake: 20 });
  assert.deepEqual(availabilityPage(0, 20, 20), { availableTake: 0, unavailableSkip: 20, unavailableTake: 20 });
});

test("availability filtering is opt-in and may be combined with existing catalogue filters", () => {
  assert.equal(listProductsQuerySchema.parse({}).availability, undefined);
  assert.equal(listProductsQuerySchema.parse({ category: "dates", sort: "price_asc", availability: "in_stock" }).availability, "in_stock");
  assert.equal(listProductsQuerySchema.safeParse({ availability: "all_stock" }).success, false);
});

test("demo status is keyed to the verified exact public stall slug", () => {
  assert.equal(isDemoStall("تمور-القصيم-6iy7y"), true);
  assert.equal(isDemoStall("تمور-القصيم"), false);
  assert.equal(isDemoStall(null), false);
});

test("delivery preview needs only the public item references and city; it rejects buyer details", () => {
  const payload = { storeId: "c123456789012345678901234", city: " الرياض ", items: [{ productId: "c123456789012345678901235", quantity: 1 }] };
  assert.equal(guestDeliveryPreviewSchema.parse(payload).city, "الرياض");
  assert.equal(guestDeliveryPreviewSchema.safeParse({ ...payload, phone: "0500000000" }).success, false);
  assert.equal(guestDeliveryPreviewSchema.safeParse({ ...payload, items: [{ ...payload.items[0], quantity: 100 }] }).success, false);
});

test("city coverage uses matching zones, region fallback and real free-shipping rules", () => {
  const zones = [{ regions: ["الرياض"], price: 15, isFree: false, minOrderAmt: 100 }, { regions: ["القصيم"], price: 22, isFree: false, minOrderAmt: null }];
  assert.deepEqual(zoneDeliveryPreview(zones, "الرياض", undefined, 80), { status: "available", shippingCost: 15 });
  assert.deepEqual(zoneDeliveryPreview(zones, "الرياض", "الرياض", 100), { status: "available", shippingCost: 0 });
  assert.deepEqual(zoneDeliveryPreview(zones, "بريدة", undefined, 80), { status: "needs_region" });
  assert.deepEqual(zoneDeliveryPreview(zones, "بريدة", "القصيم", 80), { status: "available", shippingCost: 22 });
  assert.deepEqual(zoneDeliveryPreview(zones, "جدة", "مكة", 80), { status: "unavailable" });
  assert.deepEqual(zoneDeliveryPreview([], "جدة", undefined, 80), { status: "unavailable" });
});
