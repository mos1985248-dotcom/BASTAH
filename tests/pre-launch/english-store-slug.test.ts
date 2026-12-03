import assert from "node:assert/strict";
import { test } from "node:test";
import { storeRouteSlug } from "../../lib/i18n/store-route-slug";

test("English storefront uses the same key for raw and percent-encoded Arabic slugs", () => {
  const slug = "متجر-نكهة-البيت-vnlhm";
  assert.equal(storeRouteSlug(encodeURIComponent(slug)), slug);
  assert.equal(storeRouteSlug(slug), slug);
  assert.equal(storeRouteSlug("bastah-shop-2026"), "bastah-shop-2026");
});

test("English storefront rejects malformed encodings and values that are not a single slug", () => {
  for (const value of ["", "%", "%D9", "one/two", "one%2Ftwo", "one%5Ctwo", "one%252Ftwo", "..", "%00"]) {
    assert.equal(storeRouteSlug(value), null, value);
  }
});
