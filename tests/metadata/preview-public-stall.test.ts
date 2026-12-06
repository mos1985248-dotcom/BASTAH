import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { GET } from "../../app/api/stores/[slug]/route";
import { prisma } from "../../lib/prisma";

test("public stall renders as a guest with no auth settings even if a preview cookie exists", async () => {
  const storeModel = prisma.store;
  const original = storeModel.findUnique;
  const mockStore = {
    id: "test-stall",
    slug: "coffee-fixture",
    nameAr: "بسطة قهوة للاختبار",
    userId: "synthetic-seller",
    status: "ACTIVE",
    latitude: 24.0,
    longitude: 47.0,
    sections: [{ id: "test-section", name: "قهوة" }],
    subscription: { status: "ACTIVE" },
  };
  storeModel.findUnique = (() => Promise.resolve(mockStore)) as unknown as typeof original;
  const names = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"] as const;
  const saved = names.map(key => process.env[key]);
  try {
    for (const key of names) delete process.env[key];
    const req = new NextRequest("https://example.com/api/stores/coffee-fixture", {
      headers: { cookie: "preview-session=fixture" },
    });
    const result = await GET(req, { params: Promise.resolve({ slug: "coffee-fixture" }) });
    assert.equal(result.status, 200);
    const { store } = await result.json();
    assert.equal(store.slug, "coffee-fixture");
    assert.deepEqual(store.sections, [{ id: "test-section", name: "قهوة" }]);
    assert.equal(store.isFollowing, undefined);
    assert.equal(store.userId, undefined);
    assert.equal(store.latitude, undefined);
    assert.equal(store.longitude, undefined);
  } finally {
    storeModel.findUnique = original;
    for (const [index, key] of names.entries()) {
      const value = saved[index];
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
});
