import assert from "node:assert/strict";
import test from "node:test";
import { prisma } from "../../lib/prisma";
import { TERMS_VERSION } from "../../src/config/site";
import { readTermsAcceptance, recordTermsAcceptance } from "../../lib/terms-acceptance";

const db = new URL(process.env.DATABASE_URL ?? "postgres://localhost");
assert.ok(["127.0.0.1", "localhost"].includes(db.hostname) && db.pathname === "/guest_test" && db.searchParams.get("schema") === "guest_fixture", "Disposable fixture only");

test("terms acceptance is version-specific, idempotent and scoped to the account", async () => {
  const a = await prisma.user.create({ data: { name: "Terms test A" } });
  const b = await prisma.user.create({ data: { name: "Terms test B" } });
  try {
    assert.equal((await readTermsAcceptance(a.id)).acceptedAt, null);
    await assert.rejects(recordTermsAcceptance(a.id, "old"));
    await prisma.termsAcceptance.create({ data: { userId: a.id, version: "old" } });
    assert.equal((await readTermsAcceptance(a.id)).acceptedAt, null);
    const first = await recordTermsAcceptance(a.id, TERMS_VERSION);
    assert.ok(first.acceptedAt);
    const second = await recordTermsAcceptance(a.id, TERMS_VERSION);
    assert.deepEqual(second, first);
    assert.equal((await readTermsAcceptance(b.id)).acceptedAt, null);
    assert.equal(await prisma.termsAcceptance.count({ where: { userId: a.id, version: TERMS_VERSION } }), 1);
  } finally {
    await prisma.user.deleteMany({ where: { id: { in: [a.id,b.id] } } });
    await prisma.$disconnect();
  }
});
