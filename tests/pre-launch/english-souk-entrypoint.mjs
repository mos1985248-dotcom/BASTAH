// Run against the local Next.js fixture; store data is intercepted, not written.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const base = new URL(process.env.BASTAH_TEST_URL || "http://localhost:3000");
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
const require = createRequire(process.env.BROWSER_FIXTURE_DEPS + "/package.json");
const { chromium } = require("playwright");
const store = {
  id: "walkway-fixture", nameAr: "تمور القصيم", nameEn: "Qassim Dates Fixture",
  slug: "qassim-dates-fixture", city: "بريدة", coverImage: "/images/categories/dates.webp",
  logo: null, shortDesc: "تمور مختارة من القصيم", shortDescEn: "Selected dates from Al Qassim.", isVerified: true, avgRating: 0, totalReviews: 0,
};

const untranslated = { ...store, id:"untranslated-fixture", slug:"untranslated-fixture", nameEn:"Untranslated Fixture",
  shortDesc:"وصف غير مترجم", shortDescEn:null };
for (const [width, trackCount] of [[390, 2], [820, 3], [1440, 5]]) {
  const browser = await chromium.launch({ executablePath: process.env.BASTAH_TEST_CHROMIUM || undefined,
    args: process.env.BASTAH_TEST_CHROMIUM ? ["--single-process","--disable-dev-shm-usage"] : [],
  });
  try {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
    await page.route("**/*", (route) => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
    const requests = [];
    await page.route(url => url.pathname === "/api/stores", route => {
      const url = new URL(route.request().url());
      const english = url.searchParams.get("locale") === "en";
      requests.push({ limit:url.searchParams.get("limit"), english });
      return route.fulfill({ json: {
        stores: english ? [store, untranslated] : [{ ...store, shortDescEn:null }],
        pagination:{page:1,pages:1,total:english ? 2 : 1},
      } });
    });
    await page.route("**/api/stores/cities", route => route.fulfill({json:{cities:[]}}));
    await page.route("**/api/auth/me", route => route.fulfill({json:{error:"anonymous"},status:401}));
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
      assert.ok(requests.some(request => request.limit === "5" && request.english === english));
      if (english) {
        assert.ok(await stall.getByText(store.shortDescEn,{exact:true}).isVisible());
        assert.equal(await stall.getByText(store.shortDesc,{exact:true}).count(),0);
        const missing = lane.getByRole("link",{ name:"Explore Untranslated Fixture",exact:true });
        await missing.waitFor();
        assert.equal(await missing.getByText(untranslated.shortDesc,{exact:true}).count(),0);
        assert.equal(await stall.getByText("No reviews yet").count(), 1);
        assert.equal(await stall.locator('[aria-label="Verified stall"]').count(), 1);
        const favourite = lane.getByRole("button", { name: "Save Qassim Dates Fixture to favourites on this device" });
        await favourite.click();
        assert.equal(await lane.getByRole("button", { name: "Remove Qassim Dates Fixture from favourites on this device" }).getAttribute("aria-pressed"), "true");
      } else {
        assert.ok(await stall.getByText(store.shortDesc,{exact:true}).isVisible());
      }
    };
    await inspect("ar");
    await inspect("en");
    await page.goto(new URL("/en/marketplace?view=stores",base).href,{waitUntil:"domcontentloaded"});
    const marketStall = page.getByRole("link",{name:"Explore Qassim Dates Fixture",exact:true});
    await marketStall.getByText(store.shortDescEn,{exact:true}).waitFor();
    assert.equal(await page.getByText(untranslated.shortDesc,{exact:true}).count(),0);
    assert.ok(requests.some(request=>request.limit==="12" && request.english));
    console.log(`Both English walkways use English bios and retain the Arabic homepage bio at ${width}px.`);
    await page.close();
  } finally {
    await browser.close();
  }
}
