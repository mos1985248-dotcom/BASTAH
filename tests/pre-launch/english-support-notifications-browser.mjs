import assert from "node:assert/strict";
import { createRequire } from "node:module";

const base = new URL(process.env.BASTAH_TEST_URL || "http://127.0.0.1:3000");
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
const { chromium } = createRequire(process.env.BROWSER_FIXTURE_DEPS + "/package.json")("playwright");

for (const width of [320, 1440]) {
  const browser = await chromium.launch({
    executablePath: process.env.BASTAH_TEST_CHROMIUM || undefined,
    args: process.env.BASTAH_TEST_CHROMIUM ? ["--single-process", "--disable-dev-shm-usage"] : [],
  });
  try {
    const page = await browser.newPage({ viewport: { width, height: 850 } });
    const user = { id: "fixture-buyer", role: "BUYER", name: "Example customer", email: "customer@example.test", store: null };
    const notification = {
      id: "fixture-support-notice", type: "SYSTEM", titleAr: "رد من الدعم", bodyAr: "افتح التذكرة.",
      titleEn: "New support reply", bodyEn: "A reply is ready to read.", createdAt: new Date().toISOString(), isRead: false,
      action: { href: "/dashboard/support?ticket=test-ticket", label: "فتح طلب الدعم" },
    };
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== base.origin) return route.abort();
      if (!url.pathname.startsWith("/api/")) return route.continue();
      const json = data => route.fulfill({ json: data });
      if (url.pathname === "/api/auth/me") return json({ user });
      if (url.pathname === "/api/orders") return json({ orders: [], pagination: { pages: 1 } });
      if (url.pathname === "/api/addresses") return json({ addresses: [] });
      if (url.pathname === "/api/notifications") return json({
        notifications: [notification], unreadCount: notification.isRead ? 0 : 1,
      });
      if (url.pathname === "/api/notifications/mark-read") {
        assert.deepEqual(route.request().postDataJSON(), { ids: [notification.id] });
        notification.isRead = true;
        return json({ success: true });
      }
      return json({});
    });
    await page.goto(new URL("/en/account", base).href, { waitUntil: "domcontentloaded" });
    const bell = page.getByRole("button", { name: "Notifications, 1 unread" });
    await bell.click();
    const panel = page.getByRole("region", { name: "Notifications" });
    const rect = await panel.boundingBox();
    assert.ok(rect && rect.x >= 0 && rect.x + rect.width <= width + 1);
    await panel.getByRole("button", { name: /New support reply/ }).click();
    await panel.getByText("A reply is ready to read.").waitFor();
    assert.equal(await panel.getByRole("link", { name: "Open support request" }).getAttribute("href"), "/en/support/requests/test-ticket");
    await page.getByRole("button", { name: "Notifications", exact: true }).waitFor();
    await page.keyboard.press("Escape");
    await panel.waitFor({ state: "hidden" });
  } finally {
    await browser.close();
  }
}
console.log("English support notifications passed at 320px and 1440px.");
