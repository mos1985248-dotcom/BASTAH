import assert from "node:assert/strict";

// Against the local public-page fixture with PUBLIC_PAGE_DB_FIXTURE_BLOG=published.
const base = process.env.BASTAH_BASE_URL ?? "http://localhost:3000";

async function copy(path) {
  const response = await fetch(new URL(path, base));
  assert.equal(response.status, 200, path);
  return (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
}

const [ar, en, faqAr, faqEn, blogAr, blogEn] = await Promise.all(
  ["/", "/en", "/faq", "/en/faq", "/blog", "/en/blog"].map(copy)
);
assert.match(ar, /title="السلة"/);
assert.match(ar, /title="المفضلة"/);
assert.match(ar, /استعراض البسطات/);
assert.match(ar, /أحتاج وصفًا لتمر سكري، كيلو/);
assert.match(ar, /aria-label="مثال توضيحي:[^"]+ما الذي يميّزه عندك؟/);
assert.match(en, /title="Favourites"/);
assert.match(en, /a kilo of Sukkari dates/);
assert.match(en, /aria-label="Illustrative example:[^"]+What makes yours distinctive\?/);
assert.match(faqAr, /والتسجيل اختياري/);
assert.match(faqAr, /نموذج الدعم العام/);
assert.match(faqEn, /Registration is optional/);
assert.match(faqEn, /href="\/en\/support">Public support form/);
assert.match(blogAr, /نصائح لأصحاب البسطات وأخبار المنصة/);
assert.match(blogAr, /type="button"[^>]*>أخبار بسطة<\/button>/);
assert.doesNotMatch(blogAr, /قصص النجاح/);
assert.match(blogEn, /Advice for stall owners and platform news/);
assert.match(blogEn, /Fixture platform news/);
assert.doesNotMatch(blogEn, /Draft test article|Success stories/i);
console.log("Bilingual copy, accessible menu labels and published blog categories: OK");
