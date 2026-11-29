import test from "node:test";
import assert from "node:assert/strict";
import { SingleFlight } from "../../lib/single-flight";

test("identical concurrent reads share work but completed reads are fresh", async () => {
  const flight = new SingleFlight<number>(4);
  let calls = 0;
  const load = async () => ++calls;
  const first = flight.run("a", load);
  assert.equal(first, flight.run("a", load));
  assert.deepEqual(await Promise.all([first, flight.run("b", load)]), [1, 2]);
  assert.equal(await flight.run("a", load), 3);
});

test("errors are not cached and key capacity does not block other reads", async () => {
  const flight = new SingleFlight<number>(1);
  const failed = flight.run("a", async () => { throw Error("fixture"); });
  assert.equal(failed, flight.run("a", async () => 9));
  assert.equal(await flight.run("b", async () => 2), 2);
  await assert.rejects(failed, /fixture/);
  assert.equal(await flight.run("a", async () => 3), 3);
});
