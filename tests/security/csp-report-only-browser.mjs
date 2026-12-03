import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { request } from "node:http";

const origin = new URL(process.env.BASTAH_TEST_URL ?? "http://localhost:3000");
assert.ok(["localhost", "127.0.0.1"].includes(origin.hostname), "loopback fixtures only");
const { chromium } = createRequire(process.env.BROWSER_FIXTURE_DEPS + "/package.json")("playwright");
const reportKey = "content-security-policy-report-only";
const standardKey = "content-security-policy";
const standard = "object-src 'none'; base-uri 'self'; frame-ancestors 'none'";
const alternative = await new Promise((resolve, reject) => {
  request(new URL("/en/register", origin), {
    method: "HEAD",
    headers: { host: "bastah-three.vercel.app" },
  }, res => { res.resume(); resolve(res.headers); }).on("error", reject).end();
});
assert.equal(alternative[reportKey], undefined);
assert.equal(alternative[standardKey], standard);

const browser = await chromium.launch({ executablePath: process.env.BASTAH_TEST_CHROMIUM || undefined, args: ["--no-sandbox"] });
try {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  await context.route("**/*", route => new URL(route.request().url()).origin === origin.origin ? route.continue() : route.abort());
  await context.route("**/api/auth/me", route => route.fulfill({ status: 401, json: {} }));
  await context.addInitScript(() => {
    window.fixtureCspObservations = new Set();
    addEventListener("securitypolicyviolation", event => {
      if (event.disposition === "report") {
        // Collect only directive names; no URLs, request data or inline source.
        window.fixtureCspObservations.add(event.effectiveDirective);
      }
    });
  });
  const page = await context.newPage();
  for (const path of ["/register", "/en/register", "/checkout", "/en/checkout"]) {
    const response = await page.goto(new URL(path, origin).href, { waitUntil: "domcontentloaded" });
    assert.ok(response?.ok(), path);
    const headers = await response.allHeaders();
    assert.equal(headers[standardKey], standard, path);
    assert.match(headers[reportKey] ?? "", /script-src 'self'/, path);
    const heading = page.getByRole("heading", { level: 1 }).first();
    await heading.waitFor();
    if (path.endsWith("register")) {
      const email = page.locator('input[type="email"]').first();
      await email.fill("browser-fixture@example.test");
      assert.equal(await email.inputValue(), "browser-fixture@example.test");
    }
    // Normal framework inline scripts demonstrate the report-only header is being exercised.
    await page.waitForFunction(() => window.fixtureCspObservations.has("script-src-elem"));
    const directives = await page.evaluate(() => Array.from(window.fixtureCspObservations).sort());
    console.log(`${path}: still interactive; observed ${directives.join(", ")}`);
  }
} finally {
  await browser.close();
}
