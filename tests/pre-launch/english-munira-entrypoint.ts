// Run against a disposable local Next.js instance; no live AI or support writes.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { englishShoppingGuide } from "../../components/munira/english-shopping-guide";

const fixture = process.env.BROWSER_FIXTURE_DEPS;
if (!fixture) throw new Error("Set BROWSER_FIXTURE_DEPS to a directory containing Playwright.");
const require = createRequire(fixture + "/package.json");
const { chromium } = require("playwright");
type FixtureRoute = {
  request(): { postDataJSON(): { locale: string; mode: string; message: string } };
  fulfill(response: { status: number; contentType: string; body: string }): Promise<void>;
};
const base = new URL(process.env.BASTAH_TEST_URL || "http://localhost:3000");
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname), "only run against a local fixture");

async function run() {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.BASTAH_TEST_CHROMIUM || undefined });
  try {
    const desktop = await browser.newPage({ viewport: { width: 1440, height: 950 } });
    await desktop.goto(new URL("/blog", base).href, { waitUntil: "domcontentloaded" });
    const ar = desktop.getByRole("button", { name: "اسأل منيرة", exact: true });
    await ar.waitFor();
    const arAvatar = ar.locator("img");
    await arAvatar.waitFor({ state: "visible" });
    assert.match(decodeURIComponent((await arAvatar.getAttribute("src")) ?? ""), /\/images\/munira-avatar\.png/);
    await ar.click();
    const arDialog = desktop.getByRole("dialog", { name: "اسأل منيرة", exact: true });
    await arDialog.getByRole("button", { name: "ساعديني أفتح بسطتي" }).waitFor();
    assert.equal(await arDialog.getAttribute("dir"), "rtl");
    await desktop.close();

    for (const viewport of [{ width: 1440, height: 950 }, { width: 390, height: 844 }]) {
      const page = await browser.newPage({ viewport });
      for (const status of [200, 429]) {
        await page.route("**/api/public/munira", (route: FixtureRoute) => {
          const payload = route.request().postDataJSON();
          assert.equal(payload.locale, "en");
          assert.equal(payload.mode, "ask");
          const answer = status === 200 ? englishShoppingGuide(payload.message) : { error: "بلغت الحد" };
          return route.fulfill({ status, contentType: "application/json", body: JSON.stringify(answer) });
        }, { times: 1 });
        await page.goto(new URL("/en", base).href, { waitUntil: "domcontentloaded" });
        const launcher = page.getByRole("button", { name: "Ask Munira", exact: true });
        await launcher.locator("img").waitFor({ state: "visible" });
        if (viewport.width < 768) {
          const nav = await page.getByRole("navigation", { name: "Mobile navigation" }).boundingBox();
          const button = await launcher.boundingBox();
          assert.ok(nav && button && button.y + button.height <= nav.y, "launcher must stay above the mobile nav");
        }
        await launcher.click();
        const panel = page.getByRole("dialog", { name: "Ask Munira", exact: true });
        assert.equal(await panel.getAttribute("dir"), "ltr");
        assert.equal(await panel.getByRole("button", { name: "Start a stall" }).count(), 0);
        await panel.getByRole("button", { name: "How does delivery work?" }).click();
        if (status === 200) {
          await panel.getByText(/Delivery depends on the stall/).waitFor();
          assert.equal(await panel.getByRole("link", { name: "Delivery and pickup" }).getAttribute("href"), "/en/shipping-policy");
          await panel.getByRole("button", { name: "Support" }).click();
          await panel.getByText("I agree to share these details with the support team.").waitFor();
        } else {
          await panel.getByRole("alert").filter({ hasText: "reached the message limit" }).waitFor();
        }
        await panel.getByRole("button", { name: "Close chat" }).click();
        await panel.waitFor({ state: "hidden" });
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
  console.log("Munira: Arabic desktop portrait and chat; English desktop/mobile dialog, help links, support consent, localized quotas and close.");
}
void run().catch(error => { console.error(error); process.exitCode = 1; });
