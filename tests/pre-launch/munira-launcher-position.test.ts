import assert from "node:assert/strict";
import test from "node:test";
import { absolutePosition, launcherLimits, nonOverlappingPosition, readRelativePosition, relativePosition } from "../../components/munira/launcher-position";

const size = { width: 52, height: 52 };
const viewport = { left: 0, right: 390, top: 70, bottom: 790 };
const safe = launcherLimits(viewport, size);

test("launcher stays clear of fixed header and bottom navigation", () => {
  assert.deepEqual(nonOverlappingPosition({ x: -30, y: 900 }, size, safe, []), { x: 10, y: 728 });
  assert.deepEqual(nonOverlappingPosition({ x: 275, y: -10 }, size, safe, []), { x: 275, y: 80 });
});
test("launcher can sidestep a CTA or hide if the purchase area fills the viewport", () => {
  let obstacles = [{ left: 295, right: 385, top: 350, bottom: 750 }];
  assert.deepEqual(nonOverlappingPosition({ x: 330, y: 530 }, size, safe, obstacles), { x: 233, y: 530 });
  obstacles = [{ left: 0, right: 390, top: 60, bottom: 790 }];
  assert.equal(nonOverlappingPosition({ x: 330, y: 530 }, size, safe, obstacles), null);
});
test("stored relative position survives resizing and rejects malformed entries", () => {
  const wanted = { x: 220, y: 350 };
  const stored = readRelativePosition(JSON.stringify(relativePosition(wanted, safe)));
  assert.ok(stored);
  assert.deepEqual(absolutePosition(stored, safe), wanted);
  const smaller = launcherLimits({ left: 0, right: 300, top: 140, bottom: 440 }, size);
  const resized = absolutePosition(stored, smaller);
  assert.ok(resized.x >= smaller.left && resized.x <= smaller.right);
  assert.ok(resized.y >= smaller.top && resized.y <= smaller.bottom);
  for (const bad of ["", '{}', '{"x":2,"y":0.2}', '{"x":"0.4","y":0.2}', '{"x":null,"y":0.2}']) {
    assert.equal(readRelativePosition(bad), null);
  }
});
