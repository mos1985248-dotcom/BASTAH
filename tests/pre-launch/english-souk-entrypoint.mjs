// Run against the local Next.js fixture; store data is intercepted, not written.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const base = new URL(process.env.BASTAH_TEST_URL || "http://localhost:3000");
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
const require = createRequire(process.env.BROWSER_FIXTURE_DEPS + "/package.json");
const { chromium } = require("playwright");
const browser = await chromium.launch({ executablePath: process.env.BASTAH_TEST_CHROMIUM || undefined });
const store = {
  id: "walkway-fixture", nameAr: "تمور القصيم", nameEn: "Qassim Dates Fixture",
  slug: "qassim-dates-fixture", city: "بريدة", coverImage: "/images/categories/dates.webp",
  logo: null, shortDesc: null, isVerified: true, avgRating: 0, totalReviews: 0,
};

try {
  for (const [width, trackCount] of [[390, 2], [820, 3], [1440, 5]]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
    await page.route("**/*", (route) => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
    await page.route("**/api/stores?limit=5", (route) => route.fulfill({ json: { stores: [store] } }));
    const inspect = async (locale) => {
      const english = locale === "en";
      await page.goto(new URL(english ? "/en" : "/", base).href, { waitUntil: "domcontentloaded" });
      const lane = page.getByRole("group", { name: english ? "Souk walkway" : "بسطات السوق", exact: true });
      const stall = lane.getByRole("link", { name: english ? "Explore Qassim Dates Fixture" : "ادخل بسطة تمور القصيم", exact: true });
      await stall.waitFor();
      assert.equal(await stall.getAttribute("href"), `${english ? "/en" : ""}/store/${store.slug}`);
      await lane.scrollIntoViewIfNeeded();
      const info = await lane.evaluate((el) => {
        const css = getComputedStyle(el);
        return {
          display: css.display, direction: css.direction, tracks: css.gridTemplateColumns.split(" ").length,
          runner: getComputedStyle(el, "::before").backgroundImage.includes("repeating-conic-gradient"),
          awning: getComputedStyle(el.querySelector("a > span[aria-hidden=true]")).backgroundImage.includes("repeating-linear-gradient"),
        };
      });
      assert.deepEqual(info, { display: "grid", direction: english ? "ltr" : "rtl", tracks: trackCount, runner: true, awning: true });
      const welcome = page.getByText(english ? "Welcome to our souk" : "حيّاك في ممشى بسطاتنا", { exact: true });
      assert.equal(await welcome.filter({ visible: true }).count(), 1);
      if (english) {
        assert.equal(await stall.getByText("No reviews yet").count(), 1);
        assert.equal(await stall.locator('[aria-label="Verified stall"]').count(), 1);
        const favourite = lane.getByRole("button", { name: "Save Qassim Dates Fixture to favourites on this device" });
        await favourite.click();
        assert.equal(await lane.getByRole("button", { name: "Remove Qassim Dates Fixture from favourites on this device" }).getAttribute("aria-pressed"), "true");
      }
    };
    await inspect("ar");
    await inspect("en");
    await page.close();
  }
  console.log("Arabic and English share the heritage gate, runner and real stall shape at 390, 820 and 1440px.");
} finally {
  await browser.close();
}
