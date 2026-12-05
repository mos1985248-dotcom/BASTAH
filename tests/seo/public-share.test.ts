import { test } from "node:test";
import assert from "node:assert/strict";
import { publicAlternates, publicShareMetadata } from "../../lib/seo/public-share";
import { SITE_URL, HOME_SHARE_IMAGE } from "../../src/config/site";

test("public canonical and alternate URLs are absolute and retain the Arabic route", () => {
  assert.deepEqual(publicAlternates("/products/abc", "en", "https://example.com"), {
    canonical: "https://example.com/en/products/abc",
    languages: { ar: "https://example.com/products/abc", en: "https://example.com/en/products/abc", "x-default": "https://example.com/products/abc" },
  });
  assert.equal(publicAlternates("/", "en", "https://example.com").canonical, "https://example.com/en");
});
test("default share asset is 1200 by 630 and locale is British English", () => {
  const meta = publicShareMetadata({ locale:"en", path:"/", title:"Bastah Mart", description:"  Saudi   crafts  " });
  assert.equal(meta.description, "Saudi crafts");
  assert.equal(meta.openGraph?.locale, "en_GB");
  assert.deepEqual(meta.openGraph?.images, [{ url: new URL(HOME_SHARE_IMAGE,SITE_URL).href, alt:"Bastah Mart", width:1200, height:630 }]);
});
test("product image wins over store cover; unknown dimensions are not fabricated", () => {
  const meta = publicShareMetadata({locale:"ar",path:"/products/abc",title:"تمر",description:"تمر سعودي",image:"https://example.com/product.jpg",fallbackImage:"https://example.com/cover.jpg"});
  assert.deepEqual(meta.openGraph?.images, [{url:"https://example.com/product.jpg",alt:"تمر"}]);
  assert.deepEqual(publicShareMetadata({locale:"ar",path:"/products/abc",title:"تمر",description:"تمر سعودي",image:"javascript:alert(1)",fallbackImage:"https://example.com/cover.jpg"}).openGraph?.images, [{url:"https://example.com/cover.jpg",alt:"تمر"}]);
});
