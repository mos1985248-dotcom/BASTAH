import assert from "node:assert/strict";
import { createRequire } from "node:module";

const base = new URL(process.env.BASTAH_TEST_URL || "http://localhost:3000");
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
const require = createRequire(process.env.BROWSER_FIXTURE_DEPS + "/package.json");
const { chromium } = require("playwright");
const browser = await chromium.launch({ executablePath: process.env.BASTAH_TEST_CHROMIUM || undefined, args: ["--no-sandbox"] });
const names = ["بداية", "نمو", "انطلاق", "ازدهار"];
const plans = names.map((name, i) => ({
  plan: ["FREE", "STARTER", "GROWTH", "PRO"][i],
  nameAr: ["بسطة مارت ", "بسطة ", "بسطة مارت ", ""][i] + name,
  priceMonthly: [0, 49, 99, 199][i], priceYearly: [0, 480, 960, 1920][i],
  maxProducts: [3, 20, 50, null][i],
  featuresAr: i === 2 ? ["جميع مزايا بسطة مارت نمو"] : ["متجر إلكتروني"],
}));

try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 920 }, reducedMotion: "reduce" });
    page.on("pageerror", error => console.error(error.message));
    await page.route("**/*", route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
    await page.route("**/api/auth/me", route => route.fulfill({ json: { user: null } }));
    await page.route("**/api/subscription/plans", route => route.fulfill({ json: { plans } }));
    await page.goto(new URL("/pricing", base).href, { waitUntil: "domcontentloaded" });
    const intro = page.locator(".basita-pricing-header-section");
    const heading = intro.getByRole("heading", { level: 1 });
    assert.equal((await heading.textContent()).trim(), "اختر الباقة التي تناسب بسطتك");
    assert.equal(await intro.locator("svg:not(.lucide-chevron-down)").count(), 0);
    assert.equal(await heading.evaluate(el => getComputedStyle(el, "::before").content), "none");
    const cards = page.locator(".basita-pricing-grid-section");
    for (const name of names) await cards.getByRole("heading", { name, exact: true }).waitFor();
    assert.equal(await cards.getByText("جميع مزايا نمو", { exact: true }).count(), 1);
    await intro.getByRole("button", { name: /سنوي/ }).click();
    assert.equal(await intro.getByRole("button", { name: /سنوي/ }).getAttribute("aria-pressed"), "true");
    await intro.getByRole("link", { name: "قارن الباقات" }).click();
    await page.waitForURL(url => url.hash === "#compare");
    const table = page.getByRole("table");
    for (const name of names) assert.equal(await table.getByRole("columnheader", { name: new RegExp("^" + name) }).count(), 1);
    assert.equal(await table.getByRole("columnheader", { name: /انطلاق 80 ريال/ }).count(), 1);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    if (process.env.BASTAH_SCREENSHOTS) await page.screenshot({ path: `${process.env.BASTAH_SCREENSHOTS}/pricing-ar-${width}.png` });
    await page.close();
  }
  console.log("Arabic pricing header, unbranded plan names and annual comparison passed at 390px and 1440px.");
} finally {
  await browser.close();
}
