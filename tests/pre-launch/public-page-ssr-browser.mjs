import assert from "node:assert/strict";
import { createRequire } from "node:module";

const base = new URL(process.env.BASTAH_TEST_URL || "http://127.0.0.1:3117");
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
const require = createRequire(process.env.BROWSER_FIXTURE_DEPS + "/package.json");
const { chromium } = require("playwright");
const browser = await chromium.launch({ executablePath: process.env.BASTAH_TEST_CHROMIUM, args: ["--no-sandbox"] });
const badState = process.env.PUBLIC_PAGE_DB_FIXTURE_MODE;
try {
  for (const [width, scale] of [[390, 3], [1440, 1]]) {
    const context = await browser.newContext({ viewport: { width, height: 920 }, deviceScaleFactor: scale, javaScriptEnabled: false, reducedMotion: "reduce" });
    const blocked = [];
    await context.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.origin !== base.origin) return route.abort();
      if (/^\/api\/(?:categories|stores|subscription\/plans)$/.test(url.pathname)) {
        blocked.push(url.pathname);
        return route.abort();
      }
      return route.continue();
    });
    for (const [path, lang] of [["/", "ar"], ["/en", "en"], ["/pricing", "ar"], ["/en/pricing", "en"]]) {
      const page = await context.newPage();
      const response = await page.goto(new URL(path, base).href, { waitUntil: "load" });
      assert.equal(response.status(), 200, path);
      const english = lang === "en";
      const isHome = path === "/" || path === "/en";
      assert.equal(await page.locator("html").getAttribute("dir"), english ? "ltr" : "rtl");
      if (!badState) {
        await page.getByRole("heading", { name: english ? "Launch" : "انطلاق", exact: true }).first().waitFor();
        if (isHome) {
          await page.locator(english ? "#categories" : "section[aria-labelledby=categories-heading]").getByText(english ? "Fixture Dates" : "التمور", { exact: true }).waitFor();
          const welcome = page.getByText(english ? "Welcome to our souk" : "حيّاك في ممشى بسطاتنا", { exact: true });
          assert.equal(await welcome.count(), 1, "only one welcome sign");
          await welcome.waitFor();
          const stall = page.getByRole("group", { name: english ? "Souk walkway" : "بسطات السوق" }).getByText(english ? "Fixture Date Stall" : "بسطة التمور للاختبار", { exact: true });
          await stall.waitFor();
          await page.locator('img[src*="cover.webp"]').first().scrollIntoViewIfNeeded();
          await page.locator('img[src*="cover.webp"]').first().evaluate(el => el.decode());
        }
      } else if (isHome) {
        assert.equal(await page.getByRole("link", { name: english ? /^More Browse/ : "المزيد" }).first().count(), 1);
        await page.getByText(english ? (badState === "empty" ? "No featured stalls are available yet." : "Stalls could not be loaded.") :
          (badState === "empty" ? "لا توجد بسطات مميّزة حالياً" : "تعذّر تحميل البسطات"), { exact: true }).waitFor();
      }
      if (isHome) {
        await page.getByRole("link", { name: english ? "Open a stall for free" : "فتح بسطة مجانًا", exact: true }).waitFor();
        const oversized = await page.locator("img").evaluateAll(imgs => imgs.filter(img => img.currentSrc.includes("w=3840")).map(img => img.currentSrc));
        if (width < 768) assert.deepEqual(oversized, [], path);
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), path);
      await page.close();
    }
    assert.deepEqual(blocked, [], "public homepage and plan reads must not depend on browser requests");
    await context.close();
  }
  if (!badState) {
    const page = await browser.newPage({ viewport: { width: 390, height: 820 }, reducedMotion: "reduce" });
    await page.goto(new URL("/", base).href);
    const top = page.getByRole("button", { name: "الصعود إلى أعلى الصفحة", exact: true });
    await top.scrollIntoViewIfNeeded();
    assert.equal(await top.evaluate(el => getComputedStyle(el).position), "static");
    await top.click();
    await page.waitForFunction(() => scrollY === 0 && document.activeElement?.id === "site-top");
  }
  console.log(`Public homepage/pricing SSR smoke: ${badState || "data"}, Arabic/English, 390px@3x and 1440px.`);
} finally {
  await browser.close();
}
