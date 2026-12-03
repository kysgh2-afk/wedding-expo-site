import test from "node:test";
import assert from "node:assert/strict";
import { createTimedCache } from "../src/lib/timed-cache";

test("shares concurrent reads and refreshes after a bounded TTL", async () => {
  let time = 0, calls = 0;
  const cache = createTimedCache<number>(15, () => time);
  const load = async () => ++calls;
  assert.deepEqual(await Promise.all([cache.get(load), cache.get(load)]), [1, 1]);
  time = 14;
  assert.equal(await cache.get(load), 1);
  time = 15;
  assert.equal(await cache.get(load), 2);
});
test("errors are retried and never cached as empty results", async () => {
  const cache = createTimedCache<number>(100);
  await assert.rejects(cache.get(async () => { throw new Error("offline"); }));
  assert.equal(await cache.get(async () => 7), 7);
});
test("invalidating during a pending read does not restore old data", async () => {
  const cache = createTimedCache<number>(100);
  let resolve!: (n: number) => void;
  const old = cache.get(() => new Promise<number>(r => { resolve = r; }));
  await Promise.resolve();
  cache.clear();
  assert.equal(await cache.get(async () => 2), 2);
  resolve(1);
  await old;
  assert.equal(await cache.get(async () => 3), 2);
});
