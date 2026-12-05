import test from "node:test";
import assert from "node:assert/strict";
import { getSupabaseBrowserClient, isBrowserAuthConfigured } from "../../lib/supabase-browser";

test("public shell can detect absent preview auth without initializing a client", () => {
  const url = "NEXT_PUBLIC_SUPABASE_URL";
  const key = "NEXT_PUBLIC_SUPABASE_ANON_KEY";
  const originalURL = process.env[url];
  const originalKey = process.env[key];
  try {
    delete process.env[url];
    delete process.env[key];
    assert.equal(isBrowserAuthConfigured(), false);
    process.env[url] = "https://example.supabase.co";
    assert.equal(isBrowserAuthConfigured(), false);
    process.env[key] = " ";
    assert.equal(isBrowserAuthConfigured(), false);
    process.env[key] = "fixture-placeholder";
    assert.equal(isBrowserAuthConfigured(), true);
    delete process.env[url];
    assert.throws(() => getSupabaseBrowserClient());
  } finally {
    if (originalURL === undefined) delete process.env[url]; else process.env[url] = originalURL;
    if (originalKey === undefined) delete process.env[key]; else process.env[key] = originalKey;
  }
});
