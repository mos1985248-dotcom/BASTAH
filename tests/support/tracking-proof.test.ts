import assert from "node:assert/strict";
import test from "node:test";
import { isTrackingReference, trackingDigest, validTrackingDigest, TRACKING_CODE_SECONDS } from "../../lib/support/tracking-proof";

test("tracking accepts legacy and current support references only", () => {
  assert.ok(isTrackingReference("TKT-ABCDEF01234"));
  assert.ok(isTrackingReference("TKT-ABCDEF0123456789"));
  assert.ok(!isTrackingReference("ORDER-1234"));
  assert.ok(!isTrackingReference("TKT-ABCDEF/another"));
  assert.equal(TRACKING_CODE_SECONDS,600);
});

test("proof is bound to its challenge and purpose", () => {
  const secret = "synthetic-test-only-signing-secret";
  const proof = trackingDigest(secret,"code","a","123456");
  assert.ok(validTrackingDigest(proof,trackingDigest(secret,"code","a","123456")));
  assert.ok(!validTrackingDigest(proof,trackingDigest(secret,"code","b","123456")));
  assert.ok(!validTrackingDigest(proof,trackingDigest(secret,"contact","a","123456")));
  assert.ok(!validTrackingDigest(proof,"0000"));
});
