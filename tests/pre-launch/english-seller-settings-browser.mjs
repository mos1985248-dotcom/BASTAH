// Run against localhost:3000 with the usual Playwright/browser setup.
// Auth, storage and mutation routes are mocked; no live writes or AI calls.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const base = "http://localhost:3000";
const { chromium } = createRequire(process.env.BROWSER_FIXTURE_DEPS + "/package.json")("playwright");
const browser = await chromium.launch({ executablePath: process.env.BASTAH_TEST_CHROMIUM || undefined });
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 930 }, reducedMotion: "reduce" });
    page.setDefaultTimeout(12000);
    const store = {
      slug: "settings-fixture", nameAr: "بسطة تجريبية", nameEn: null, city: "الرياض",
      shortDesc: "Old biography", whatsapp: null, logo: null, coverImage: null,
      pickupEnabled: false, latitude: null, longitude: null, publicInfo: null,
    };
    const writes = [];
    let retryLoad = false;
    await page.addInitScript(() => sessionStorage.setItem("bastah.munira.welcome.v1", "1"));
    await page.route("**/*", route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
    await page.route("**/api/auth/me", route => route.fulfill({ json: {
      user: { id: "settings-seller", name: "Seller fixture", role: "SELLER", store: { id: "settings-store", slug: store.slug, status: "ACTIVE" } },
    } }));
    await page.route("**/api/auth/terms", route => route.fulfill({ json: { acceptedAt: "2026-01-01T00:00:00.000Z" } }));
    await page.route("**/api/dashboard/store", route => {
      if (!retryLoad) { retryLoad = true; return route.fulfill({ status: 503, json: { error: "تعذّر التحميل" } }); }
      return route.fulfill({ json: { store } });
    });
    await page.route("**/api/ai/translate", route => {
      assert.deepEqual(route.request().postDataJSON(), { title: "بسطة تجريبية", from: "ar", to: "en", purpose: "store-name" });
      return route.fulfill({ json: { title: "Fixture Family Stall" } });
    });
    const mutation = (part) => (route) => {
      assert.equal(route.request().method(), "PATCH");
      const data = route.request().postDataJSON();
      writes.push({ part, data });
      if (part === "profile") Object.assign(store, data);
      else store.publicInfo = { ...store.publicInfo, ...data };
      return route.fulfill({ json: part === "profile" ? { store } : { publicInfo: store.publicInfo } });
    };
    await page.route("**/api/stores/settings-fixture", mutation("profile"));
    await page.route("**/api/stores/settings-fixture/public-info", mutation("public"));
    await page.route("**/api/uploads/store", route => {
      assert.equal(route.request().method(), "POST");
      const data = route.request().postData();
      assert.match(data, /name="slug"\r\n\r\nsettings-fixture/);
      assert.match(data, /name="field"\r\n\r\nlogo/);
      assert.match(data, /name="file"; filename="stall.png"/);
      return route.fulfill({ status: 201, json: { store: { logo: "/images/logo-icon.png", coverImage: null } } });
    });

    await page.goto(base + "/en/seller/settings#pickup", { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { level: 1, name: "Stall settings" }).waitFor();
    await page.getByRole("alert").filter({ hasText: "We couldn’t load your stall settings." }).waitFor();
    await page.getByRole("button", { name: "Try again", exact: true }).click();
    const profile = page.getByRole("region", { name: "Stall profile" });
    const details = page.getByRole("region", { name: "Story and public details" });
    const pickup = page.getByRole("region", { name: "Pickup at your stall" });
    await pickup.waitFor();
    await page.waitForFunction(() => {
      const bounds = document.getElementById("pickup")?.getBoundingClientRect();
      return bounds && scrollY > 0 && bounds.top < innerHeight && bounds.bottom > 0;
    });

    // Stored EN name is only sent after review; the Arabic name and other fields are untouched.
    await profile.getByRole("button", { name: "Suggest an English name" }).click();
    await profile.getByText("Review or edit the suggestion before saving.").waitFor();
    assert.equal(await profile.getByLabel("Stall name in English (optional)").inputValue(), "Fixture Family Stall");
    assert.equal(writes.length, 0);
    await profile.getByLabel("Stall name in English (optional)").fill("Reviewed Fixture Stall");
    await profile.getByRole("textbox", { name: /^Short bio/ }).fill("Updated biography");
    await profile.getByRole("button", { name: "Save stall profile" }).click();
    await profile.getByText("Changes saved.").waitFor();
    assert.deepEqual(writes.at(-1), { part: "profile", data: { nameEn: "Reviewed Fixture Stall", shortDesc: "Updated biography" } });

    await details.getByLabel("Stall story in Arabic").fill("نص تجريبي");
    await details.getByLabel("Story tags").fill("تمور، محلي");
    await details.getByLabel("Displayed payment methods").fill("Cash, Card");
    await details.getByLabel("Return period in days").fill("0");
    await details.getByRole("button", { name: "Save public details" }).click();
    await details.getByText("Changes saved.").waitFor();
    assert.deepEqual(writes.at(-1), { part: "public", data: { storyAr: "نص تجريبي", storyTags: ["تمور", "محلي"], paymentMethods: ["Cash", "Card"], returnPolicyDays: 0 } });

    await pickup.getByRole("checkbox", { name: "Allow pickup at my stall" }).check();
    await pickup.getByRole("button", { name: "Save pickup settings" }).click();
    await pickup.getByRole("alert").filter({ hasText: "Enter both latitude and longitude" }).waitFor();
    assert.equal(writes.length, 2);
    await pickup.getByLabel("Latitude").fill("24.7136");
    await pickup.getByLabel("Longitude").fill("46.6753");
    await pickup.getByRole("button", { name: "Save pickup settings" }).click();
    await pickup.getByText("Changes saved.").waitFor();
    assert.deepEqual(writes.at(-1), { part: "profile", data: { pickupEnabled: true, latitude: 24.7136, longitude: 46.6753 } });

    const images = page.getByRole("region", { name: "Logo and cover image" });
    await images.getByLabel("Choose a new logo").setInputFiles({ name: "stall.png", mimeType: "image/png", buffer: Buffer.from("fixture") });
    await images.getByRole("button", { name: "Upload logo" }).click();
    await images.getByText("Logo updated.").waitFor();
    assert.equal(await images.getByRole("img", { name: "Current stall logo" }).getAttribute("src"), "/images/logo-icon.png");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "Settings must not overflow");
    await page.close();
  }
  console.log("English seller settings passed at 390 and 1440px: retry, scoped profile/public saves, suggestion review, pickup guard and save, and multipart logo upload.");
} finally {
  await browser.close();
}
