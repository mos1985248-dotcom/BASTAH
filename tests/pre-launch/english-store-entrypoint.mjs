// Run only with the disposable local database used by the browser-checkout fixture.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const database = new URL(process.env.DATABASE_URL ?? "");
assert.equal(database.hostname, "127.0.0.1");
assert.equal(database.port, "5432");
assert.equal(database.pathname, "/guest_test");
assert.equal(database.searchParams.get("schema"), "guest_fixture");

const base = "http://localhost:3000";
const suffix = randomUUID().slice(0, 8);
const fixtureSlugs = [`بسطة-اختبار-${suffix}`, `english-test-${suffix}`];
const missing = `unavailable-test-${suffix}`;
const expiredSlug = `expired-english-store-${suffix}`;
const prisma = new PrismaClient();
const require = createRequire(process.env.BROWSER_FIXTURE_DEPS + "/package.json");
const { chromium } = require("playwright");
let browser;
const userIds = [];
const storeIds = [];

async function seed(slug, nameEn, subscriptionStatus = "ACTIVE") {
  const user = await prisma.user.create({ data: { name: "English storefront fixture seller", role: "SELLER" } });
  userIds.push(user.id);
  const store = await prisma.store.create({
    data: {
      userId: user.id,
      nameAr: "بسطة اختبار",
      nameEn,
      slug,
      city: "الرياض",
      description: "وصف الاختبار الأصلي",
      subscription: { create: { status: subscriptionStatus } },
    },
  });
  storeIds.push(store.id);
}

async function open(slug) {
  const response = await fetch(`${base}/en/store/${encodeURIComponent(slug)}`, { redirect: "manual" });
  return { status: response.status, body: await response.text() };
}

try {
  for (const slug of fixtureSlugs) await seed(slug, "English Fixture Shop");
  await seed(expiredSlug, "Private Fixture Shop", "EXPIRED");

  for (const slug of fixtureSlugs) {
    const { status, body } = await open(slug);
    assert.equal(status, 200, slug);
    assert.match(body, /<h1[^>]*id="english-shop-name"[^>]*>.*?English Fixture Shop/s, slug);
    for (const feature of ["Products from this stall", "Follow this stall", "Customer reviews", "The story behind the stall", "Local pickup", "Back to stall products"]) assert.ok(body.includes(feature), feature);

    assert.match(body, /Riyadh/, slug);
    assert.match(body, /<summary>Read the seller’s original story<\/summary>/, slug);
    assert.match(body, /canonical[^>]*\/en\/store\//, slug);
  }

  browser = await chromium.launch({headless:true, executablePath:process.env.BASTAH_TEST_CHROMIUM || undefined});
  const page = await browser.newPage();
  for (const slug of [missing, expiredSlug]) {
    const { status, body } = await open(slug);
    assert.equal(status, 404, slug);
    assert.doesNotMatch(body, /Private Fixture Shop/, slug);
    await page.goto(`${base}/en/store/${slug}`);
    await page.getByRole("heading", { name: "Stall not found", exact: true }).waitFor({timeout:10000});
    assert.equal(await page.getByRole("link", { name: "Back to the Souk", exact: true }).getAttribute("href"), "/en/marketplace?view=stores");
  }

  console.log("English storefront routes passed: encoded Arabic, ASCII, missing, expired subscription.");
} finally {
  await browser?.close();
  if (storeIds.length) {
    await prisma.storeSubscription.deleteMany({ where: { storeId: { in: storeIds } } });
    await prisma.store.deleteMany({ where: { id: { in: storeIds } } });
  }
  if (userIds.length) await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  await prisma.$disconnect();
}
