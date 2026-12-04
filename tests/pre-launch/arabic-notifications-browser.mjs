import assert from "node:assert/strict";
import { createRequire } from "node:module";

const base = new URL(process.env.BASTAH_TEST_URL || "http://localhost:3000");
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
const { chromium } = createRequire(process.env.BROWSER_FIXTURE_DEPS + "/package.json")("playwright");
const browser = await chromium.launch({ executablePath: process.env.BASTAH_TEST_CHROMIUM || undefined, args: ["--no-sandbox"] });
try {
  for (const width of [320, 390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 850 } });
    await page.route("**/*", route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
    const user = { id: "fixture-buyer", role: "BUYER", name: "متسوق تجريبي", email: "customer@example.test", store: null };
    await page.route("**/api/auth/me", route => route.fulfill({ json: { user } }));
    await page.route("**/api/orders/test-order?view=receipt", route => route.fulfill({ json: { order: {
      orderNumber: "NOTIFICATION-TEST-001", status: "SHIPPED", paymentStatus: "PAID", paymentMethod: "CASH_ON_DELIVERY",
      subtotal: 50, shippingCost: 0, codFee: 0, discountAmount: 0, taxAmount: 0, total: 50,
      shippingCity: "الرياض", shippingAddress: "عنوان تجريبي", store: { nameAr: "بسطة تجريبية", slug: "fixture-stall" },
      items: [{ nameAr: "منتج تجريبي", quantity: 1, total: 50 }], bankTransferSubmittedAt: null,
    } } }));
    const now = new Date().toISOString();
    const notifications = [
      { id: "order-notification", type: "ORDER", titleAr: "طلبك في الطريق إليك", bodyAr: "شُحن طلبك التجريبي.", createdAt: now, isRead: false, action: { href: "/orders/test-order", label: "فتح الطلب" } },
      { id: "support-notification", type: "SYSTEM", titleAr: "ردّ جديد على تذكرتك", bodyAr: "وصل ردّ جديد من فريق الدعم.", createdAt: now, isRead: false, action: { href: "/dashboard/support?ticket=test-ticket", label: "فتح طلب الدعم" } },
      { id: "plain-notification", type: "SYSTEM", titleAr: "تحديث في المنصة", bodyAr: "هذا هو النص الكامل.", createdAt: now, isRead: true },
    ];
    let failRead = true;
    let failLoad = false;
    await page.route("**/api/notifications?*", route => failLoad
      ? route.fulfill({ status: 503, json: {} })
      : route.fulfill({ json: { notifications, unreadCount: notifications.filter(n => !n.isRead).length } }));
    await page.route("**/api/notifications/mark-read", route => {
      const { ids } = route.request().postDataJSON();
      if (failRead) return route.fulfill({ status: 503, json: {} });
      for (const notification of notifications) if (!ids || ids.includes(notification.id)) notification.isRead = true;
      return route.fulfill({ json: { success: true } });
    });
    await page.goto(new URL("/pricing", base).href, { waitUntil: "domcontentloaded" });
    const bell = page.getByRole("button", { name: /^الإشعارات/ });
    await bell.getAttribute("aria-expanded");
    await page.getByRole("button", { name: /الإشعارات، 2 غير مقروءة/ }).waitFor();
    await bell.click();
    const panel = page.getByRole("region", { name: "الإشعارات" });
    await panel.waitFor();
    const rect = await panel.boundingBox();
    assert.ok(rect.x >= 0 && rect.x + rect.width <= width, "notification panel fits the viewport");
    const order = panel.getByRole("button", { name: /طلبك في الطريق/ });
    await order.focus();
    await page.keyboard.press("Enter");
    await panel.getByText("شُحن طلبك التجريبي.").waitFor();
    await panel.getByText(/تعذّر تحديث حالة القراءة/).waitFor();
    assert.equal(await panel.getByRole("link", { name: "فتح الطلب" }).getAttribute("href"), "/orders/test-order");
    assert.match(await bell.getAttribute("aria-label"), /2 غير مقروءة/);
    failRead = false;
    await order.click();
    await order.click();
    await page.getByRole("button", { name: /الإشعارات، 1 غير مقروءة/ }).waitFor();
    await panel.getByRole("button", { name: /ردّ جديد على تذكرتك/ }).click();
    assert.equal(await panel.getByRole("link", { name: "فتح طلب الدعم" }).getAttribute("href"), "/dashboard/support?ticket=test-ticket");
    await page.getByRole("button", { name: "الإشعارات", exact: true }).waitFor();
    await panel.getByRole("button", { name: /تحديث في المنصة/ }).click();
    await panel.getByText("هذا هو النص الكامل.").waitFor();
    await page.keyboard.press("Escape");
    await panel.waitFor({ state: "hidden" });
    assert.ok(await bell.evaluate(el => el === document.activeElement));
    failLoad = true;
    await bell.click();
    await panel.getByText("تعذّر تحميل الإشعارات.").waitFor();
    failLoad = false;
    await panel.getByRole("button", { name: "حاول مرة أخرى" }).click();
    await panel.getByText("تعذّر تحميل الإشعارات.").waitFor({ state: "hidden" });
    if (width === 390) {
      await panel.getByRole("button", { name: /طلبك في الطريق/ }).click();
      await panel.getByRole("link", { name: "فتح الطلب" }).click();
      await page.waitForURL(url => url.pathname === "/orders/test-order");
      await page.getByText(/NOTIFICATION-TEST-001/).waitFor();
    }
    await page.close();
  }
  console.log("Arabic buyer notifications passed at 320px, 390px, and 1440px (isolated browser fixtures).");
} finally {
  await browser.close();
}
