import test from "node:test";
import assert from "node:assert/strict";
import { bilingualMetadata, pageDescription, unpublishedMetadata } from "../../lib/share-metadata";
import { shareImageSource } from "../../lib/share-image-source";
import { SITE_URL } from "../../src/config/site";
import { HTML_LIMITED_BOT_UA_RE } from "next/dist/shared/lib/router/utils/html-bots";

test("uses the real bilingual home paths and absolute share links", () => {
  for (const locale of ["ar", "en"] as const) {
    const meta = bilingualMetadata(locale, "/", { title: "Test", description: "Details" });
    const url = locale === "ar" ? SITE_URL + "/" : SITE_URL + "/en";
    assert.equal(meta.alternates?.canonical, url);
    assert.deepEqual(meta.alternates?.languages, { ar: SITE_URL + "/", en: SITE_URL + "/en", "x-default": SITE_URL + "/" });
    assert.equal(meta.openGraph?.locale, locale === "ar" ? "ar_SA" : "en_US");
    assert.deepEqual(meta.openGraph?.images, [{ url: SITE_URL + "/images/bastah-share.jpg", width: 1200, height: 630, alt: "Test" }]);
    assert.equal(meta.twitter && "card" in meta.twitter && meta.twitter.card, "summary_large_image");
  }
});

test("an unpublished listing has no listing metadata or alternatives", () => {
  const meta = unpublishedMetadata("ar");
  assert.deepEqual(meta.robots, { index: false, follow: false });
  assert.equal(meta.alternates, null);
  assert.equal(meta.openGraph, null);
  assert.equal(meta.twitter, null);
});

test("uses the default Next.js blocking list for sharing agents", () => {
  for (const ua of ["WhatsApp/2.23", "facebookexternalhit/1.1", "Twitterbot/1.0", "LinkedInBot/1.0"]) {
    assert.equal(HTML_LIMITED_BOT_UA_RE.test(ua), true);
  }
  assert.equal(HTML_LIMITED_BOT_UA_RE.test("Mozilla/5.0 Chrome/140.0"), false);
});

test("chooses only bundled catalog images or this project's public catalog bucket", () => {
  const base = "https://bastah-test.supabase.co";
  assert.deepEqual(shareImageSource("/demo-stalls/qassim/cover.webp", base), { path: "demo-stalls/qassim/cover.webp" });
  const allowed = base + "/storage/v1/object/public/basita-media/products/a/b.webp";
  assert.deepEqual(shareImageSource(allowed, base), { url: new URL(allowed) });
  for (const disallowed of [
    "https://elsewhere.supabase.co/storage/v1/object/public/basita-media/products/a/b.webp",
    base + "/storage/v1/object/private/basita-media/products/a/b.webp",
    base + "/storage/v1/object/public/basita-media/users/a/b.webp",
    "/demo-stalls/../public-image.webp",
  ]) assert.equal(shareImageSource(disallowed, base), null);
});

test("bounds metadata snippets without cutting a UTF-16 pair", () => {
  assert.equal(pageDescription(" ", "fallback"), "fallback");
  assert.equal(pageDescription("x".repeat(178) + "☕".repeat(4), "fallback").slice(-2), "☕…");
  assert.equal(Array.from(pageDescription("🙂".repeat(181), "fallback")).length, 180);
});
