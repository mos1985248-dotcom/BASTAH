import assert from "node:assert/strict";
import { createRequire } from "node:module";

const base = new URL(process.env.BASTAH_TEST_URL || "http://127.0.0.1:3000");
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
const { chromium } = createRequire(process.env.BROWSER_FIXTURE_DEPS + "/package.json")("playwright");
const args = process.env.BASTAH_TEST_CHROMIUM ? ["--single-process", "--disable-dev-shm-usage"] : [];
const separation = (a, b) => a.x + a.width <= b.x || a.x >= b.x + b.width || a.y + a.height <= b.y || a.y >= b.y + b.height;

for (const { width, height, locale } of [{ width: 1440, height: 900, locale: "en" }, { width: 390, height: 850, locale: "ar" }]) {
  const mobile = width < 768;
  const browser = await chromium.launch({ executablePath: process.env.BASTAH_TEST_CHROMIUM || undefined, args });
  try {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: mobile });
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.origin !== base.origin) return route.abort();
      if (url.pathname === "/api/auth/me") return route.fulfill({ status: 401, json: {} });
      if (url.pathname.startsWith("/api/")) return route.fulfill({ json: { stores: [], products: [], categories: [], plans: [] } });
      return route.continue();
    });
    const home = locale === "en" ? "/en" : "/";
    await page.goto(new URL(home, base).href, { waitUntil: "domcontentloaded" });
    const button = page.locator("#public-munira-launch");
    await page.locator("[data-munira-drag-hint]").waitFor();
    const before = await button.boundingBox();
    assert.ok(before && before.width >= 44);
    const x = before.x + before.width / 2, y = before.y + before.height / 2;
    const targetX = mobile ? 190 : 650, targetY = mobile ? 400 : 500;
    if (mobile) {
      const cdp = await page.context().newCDPSession(page);
      const touch = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
      await touch("touchStart", [{ x, y }]);
      await touch("touchMove", [{ x: (x + targetX) / 2, y: (y + targetY) / 2 }]);
      await touch("touchMove", [{ x: targetX, y: targetY }]);
      await touch("touchEnd", []);
    } else {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(targetX, targetY, { steps: 10 });
      await page.mouse.up();
    }
    await page.waitForFunction(key => localStorage.getItem(key), "bastah.munira.position.v1." + (mobile ? "mobile" : "desktop"));
    const after = await button.boundingBox();
    assert.ok(Math.abs(after.x - before.x) + Math.abs(after.y - before.y) > 60);
    assert.equal(await page.getByRole("dialog").count(), 0, "drag does not open chat");
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(box => {
      const rect = document.querySelector("#public-munira-launch").getBoundingClientRect();
      return Math.abs(rect.x - box.x) <= 1 && Math.abs(rect.y - box.y) <= 1;
    }, after);
    await page.evaluate(box => {
      const obstacle = document.createElement("button");
      obstacle.id = "fixture-purchase-obstacle";
      obstacle.dataset.muniraClear = "";
      Object.assign(obstacle.style, { position: "fixed", left: box.x + "px", top: box.y + "px",
        width: box.width + "px", height: box.height + "px" });
      document.body.append(obstacle);
    }, after);
    await page.waitForFunction(box => {
      const rect = document.querySelector("#public-munira-launch").getBoundingClientRect();
      return Math.abs(rect.x - box.x) + Math.abs(rect.y - box.y) > 20;
    }, after);
    const obstacle = await page.locator("#fixture-purchase-obstacle").boundingBox();
    assert.ok(separation(await button.boundingBox(), obstacle), "saved launcher is moved off a buying control");
    await page.waitForTimeout(1350);
    assert.equal(await page.locator("[data-munira-drag-hint]").count(), 0, "hint does not repeat after reload");
    await button.focus();
    await button.press("Enter");
    await page.getByRole("dialog").waitFor();
    console.log(`Munira ${locale} drag, one-time hint, persistence, collision and keyboard opening passed at ${width}px.`);
  } finally { await browser.close(); }
}
