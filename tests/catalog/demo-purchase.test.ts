import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import test from "node:test";
import { NextRequest, NextResponse } from "next/server";
import { DEMO_STALL_NOTICE_AR, isDemoStall } from "../../lib/demo-stalls";
import { setGuestSession } from "../../lib/guest-order-session";

const demoStoreId = "c123456789012345678901234";
const demoProductId = "c123456789012345678901235";

test("the DB flag is authoritative and legacy demo payloads still render badges", () => {
  assert.equal(isDemoStall("a-new-dedicated-demo-stall", true), true);
  assert.equal(isDemoStall("تمور-القصيم-6iy7y", false), false);
  assert.equal(isDemoStall("تمور-القصيم-6iy7y"), true);
  assert.equal(isDemoStall("normal-stall", false), false);
});

test("direct guest confirmation declines a demo before creating an order, reserving stock or calculating shipping", async (t) => {
  const env: Record<string, string> = {
    GUEST_CHECKOUT_ENABLED: "true",
    UPSTASH_REDIS_REST_URL: "https://redis-fixture.invalid",
    UPSTASH_REDIS_REST_TOKEN: "fixture",
  };
  for (const [key, value] of Object.entries(env)) {
    const previous = process.env[key];
    t.after(() => {
      if (previous === undefined) delete process.env[key];
      else process.env[key] = previous;
    });
    process.env[key] = value;
  }
  const failWrite = () => { throw new Error("Fixture must not create or reserve anything"); };
  const transaction = t.mock.fn(failWrite);
  const shipping = t.mock.fn(failWrite);
  const productLookup = t.mock.fn(async () => [
    { id: demoProductId, store: { slug: "fixture-demo-stall", isDemo: true } },
  ]);
  const fixtureGlobal = globalThis as typeof globalThis & { prisma?: unknown };
  const previousPrisma = fixtureGlobal.prisma;
  t.after(() => { fixtureGlobal.prisma = previousPrisma; });
  fixtureGlobal.prisma = {
    order: { findFirst: async () => null },
    storeSubscription: { findUnique: async () => ({ status: "ACTIVE", store: { status: "ACTIVE", city: "الرياض" } }) },
    product: { findMany: productLookup },
    $transaction: transaction,
    store: { findUnique: shipping },
  };
  const [{ authRateLimit }, { POST }] = await Promise.all([
    import("../../lib/rate-limit"),
    import("../../app/api/guest-checkout/confirm/route"),
  ]);
  assert.ok(authRateLimit);
  t.mock.method(authRateLimit, "limit", async () => ({
    success: true, remaining: 4, reset: Date.now(), limit: 5, pending: Promise.resolve(),
  }));
  const origin = "https://guest-demo.fixture.test";
  const cookieResponse = NextResponse.json({});
  setGuestSession(cookieResponse, randomBytes(32).toString("hex"));
  const cookie = cookieResponse.headers.get("set-cookie")!.split(";", 1)[0];
  const response = await POST(new NextRequest(origin + "/api/guest-checkout/confirm", {
    method: "POST",
    headers: { origin, cookie, "content-type": "application/json" },
    body: JSON.stringify({
      storeId: demoStoreId, items: [{ productId: demoProductId, quantity: 1 }],
      name: "زائر الاختبار", phone: "0500000000", city: "الرياض", region: "الرياض",
      address: "عنوان الاختبار فقط", paymentMethod: "CASH_ON_DELIVERY",
      requestId: randomUUID(), acceptedTerms: true,
      expected: { subtotal: 50, shippingCost: 10, codFee: 0, taxAmount: 0, total: 60 },
    }),
  }));
  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), { error: DEMO_STALL_NOTICE_AR });
  assert.equal(productLookup.mock.callCount(), 1);
  assert.equal(transaction.mock.callCount(), 0);
  assert.equal(shipping.mock.callCount(), 0);
});
