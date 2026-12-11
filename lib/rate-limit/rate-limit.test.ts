import assert from "node:assert/strict";
import test from "node:test";
import { createRateLimiter, limitKey, rateLimitMessage, type CounterStore } from "../rate-limit/core.ts";

/**
 * In-memory store with the same atomic contract as Redis/Postgres: one read,
 * one write, nothing awaited between them.
 */
function memoryStore(start = Date.now()): CounterStore & { now: number } {
  const counters = new Map<string, { count: number; expiresAt: number }>();
  const state = {
    now: start,
    counters,
    async consume(key: string, limit: number, windowSeconds: number) {
      const current = counters.get(key);
      const now = state.now;
      if (!current || current.expiresAt <= now) {
        counters.set(key, { count: 1, expiresAt: now + windowSeconds * 1000 });
        return { remaining: limit - 1, retryAfterSeconds: windowSeconds };
      }
      current.count += 1;
      return {
        remaining: limit - current.count,
        retryAfterSeconds: Math.ceil((current.expiresAt - now) / 1000),
      };
    },
    async clear(key: string) {
      counters.delete(key);
    },
  };
  return state;
}

test("allows attempts under the limit", async () => {
  const limiter = createRateLimiter(memoryStore());
  const first = await limiter.limit("login-ip", "1.2.3.4", 3, 60);
  const second = await limiter.limit("login-ip", "1.2.3.4", 3, 60);
  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  assert.equal(second.remaining, 1);
});

test("blocks the attempt after the limit", async () => {
  const limiter = createRateLimiter(memoryStore());
  await limiter.limit("login-ip", "1.2.3.4", 2, 60);
  await limiter.limit("login-ip", "1.2.3.4", 2, 60);
  const blocked = await limiter.limit("login-ip", "1.2.3.4", 2, 60);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, "limited");
  assert.equal(blocked.remaining, 0);
  assert.ok(blocked.retryAfterSeconds > 0);
  assert.match(rateLimitMessage(blocked), /Too many attempts\. Please wait \d+ minute/);
});

test("buckets do not share counters", async () => {
  const limiter = createRateLimiter(memoryStore());
  await limiter.limit("login-email", "a@example.com", 1, 60);
  const other = await limiter.limit("login-ip", "a@example.com", 1, 60);
  assert.equal(other.ok, true);
});

test("window reset allows a new attempt", async () => {
  const store = memoryStore();
  const limiter = createRateLimiter(store);
  await limiter.limit("reset-ip", "1.2.3.4", 1, 60);
  const blocked = await limiter.limit("reset-ip", "1.2.3.4", 1, 60);
  assert.equal(blocked.ok, false);

  store.now += 61_000;
  const afterReset = await limiter.limit("reset-ip", "1.2.3.4", 1, 60);
  assert.equal(afterReset.ok, true);
});

test("concurrent calls count every attempt", async () => {
  const limiter = createRateLimiter(memoryStore());
  const results = await Promise.all(
    Array.from({ length: 20 }, () => limiter.limit("contact-seller", "user-1", 5, 3600)),
  );
  assert.equal(results.filter((result) => result.ok).length, 5);
  assert.equal(results.filter((result) => !result.ok).length, 15);
});

test("fails closed on sensitive routes and open on low-risk ones", async () => {
  const broken: CounterStore = {
    async consume() {
      throw new Error("store down");
    },
    async clear() {},
  };
  const limiter = createRateLimiter(broken);
  assert.equal((await limiter.limit("login-ip", "x", 5, 60, { failClosed: true })).ok, false);
  assert.equal((await limiter.limit("listing-create", "x", 5, 60)).ok, true);
});

test("clear forgets a bucket after a correct password", async () => {
  const limiter = createRateLimiter(memoryStore());
  await limiter.limit("login-email", "a@example.com", 1, 900);
  assert.equal((await limiter.limit("login-email", "a@example.com", 1, 900)).ok, false);
  await limiter.clear("login-email", "a@example.com");
  assert.equal((await limiter.limit("login-email", "a@example.com", 1, 900)).ok, true);
});

test("keys are hashed and bucket-scoped", () => {
  const key = limitKey("login-ip", " 1.2.3.4 ");
  assert.ok(key.startsWith("passon:rl:login-ip:"));
  assert.ok(!key.includes("1.2.3.4"));
  assert.equal(key, limitKey("login-ip", "1.2.3.4"));
});
