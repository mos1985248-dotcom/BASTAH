const { test } = require("node:test");
const assert = require("node:assert/strict");

async function readHeaders(commit) {
  const previous = process.env.VERCEL_GIT_COMMIT_SHA;
  const path = require.resolve("../../next.config.js");
  try {
    if (commit === undefined) delete process.env.VERCEL_GIT_COMMIT_SHA;
    else process.env.VERCEL_GIT_COMMIT_SHA = commit;
    delete require.cache[path];
    const rules = await require(path).headers();
    return Object.fromEntries(
      rules.find((rule) => rule.source === "/:path*").headers.map(({key, value}) => [key.toLowerCase(), value]),
    );
  } finally {
    if (previous === undefined) delete process.env.VERCEL_GIT_COMMIT_SHA;
    else process.env.VERCEL_GIT_COMMIT_SHA = previous;
    delete require.cache[path];
  }
}

test("returns only the seven-character Git build ID on the catch-all route", async () => {
  const headers = await readHeaders("89ABCDEF".repeat(5));
  assert.equal(headers["x-build-sha"], "89abcde");
  assert.equal(headers["x-frame-options"], "DENY");
});

test("does not emit an empty or malformed build ID", async () => {
  for (const invalid of [undefined, "", "1234567","g".repeat(40)]) {
    assert.equal((await readHeaders(invalid))["x-build-sha"], undefined);
  }
});
