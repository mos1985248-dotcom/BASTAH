import { test } from "node:test";
import assert from "node:assert/strict";
import { canBootstrapAdmin, canReadProduct } from "../../lib/access-security";

test("anonymous and unrelated customers only read published active products", () => {
  for (const product of ["ACTIVE", "DRAFT", "ARCHIVED", "OUT_OF_STOCK"]) {
    for (const store of ["ACTIVE", "SUSPENDED", "PENDING"]) {
      for (const subscribed of [true, false]) {
        assert.equal(canReadProduct(product, store, subscribed, false),
          product === "ACTIVE" && store === "ACTIVE" && subscribed);
      }
    }
  }
});

test("owner or administrator can preview private products, but never archived products", () => {
  assert.equal(canReadProduct("DRAFT", "ACTIVE", true, true), true);
  assert.equal(canReadProduct("ACTIVE", "SUSPENDED", false, true), true);
  assert.equal(canReadProduct("ARCHIVED", "ACTIVE", true, true), false);
});

test("admin bootstrap requires confirmed current identity matching stored and configured email", () => {
  const email = "admin@example.test";
  const confirmed = { email, email_confirmed_at: "2026-01-01T00:00:00Z" };
  assert.equal(canBootstrapAdmin(email, email, confirmed), true);
  assert.equal(canBootstrapAdmin(email, email, { email }), false);
  assert.equal(canBootstrapAdmin(email, email, { ...confirmed, email: "other@example.test" }), false);
  assert.equal(canBootstrapAdmin(email, "other@example.test", confirmed), false);
  assert.equal(canBootstrapAdmin(undefined, email, confirmed), false);
  assert.equal(canBootstrapAdmin(email, email, { email: null, email_confirmed_at: confirmed.email_confirmed_at }), false);
});
