import * as Sentry from "@sentry/nextjs";
import { createServerSupabase } from "./supabase/server";
import {
  createRateLimiter,
  rateLimitMessage,
  type CounterStore,
  type RateLimitOptions,
  type RateLimitResult,
} from "./rate-limit/core";

export { rateLimitMessage };
export type { RateLimitOptions, RateLimitResult };

/**
 * Fixed-window rate limiting with two backends:
 *
 *  1. Upstash Redis over its REST API, when UPSTASH_REDIS_REST_URL and
 *     UPSTASH_REDIS_REST_TOKEN are set (no extra dependency).
 *  2. A Supabase counter table (consume_rate_limit), so the limit still works
 *     before Upstash is connected. The RPC counts inside one upsert, so two
 *     concurrent requests cannot both read the same old count.
 *
 * Identifiers are hashed before they leave the process, so an email address or
 * IP is never stored in plain text in either store.
 */

const UPSTASH_URL = (process.env.UPSTASH_REDIS_REST_URL ?? "").replace(/\/$/, "");
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN ?? "";

const upstashStore: CounterStore = {
  async consume(key, limit, windowSeconds) {
    const response = await fetch(`${UPSTASH_URL}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${UPSTASH_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", key],
        ["EXPIRE", key, String(windowSeconds), "NX"],
        ["TTL", key],
      ]),
      cache: "no-store",
    });

    if (!response.ok) throw new Error(`Upstash HTTP ${response.status}`);

    const rows = (await response.json()) as { result?: number | string }[];
    const count = Number(rows[0]?.result ?? 0);
    const ttl = Number(rows[2]?.result ?? windowSeconds);
    return { remaining: limit - count, retryAfterSeconds: ttl > 0 ? ttl : windowSeconds };
  },

  async clear(key) {
    const response = await fetch(`${UPSTASH_URL}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${UPSTASH_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([["DEL", key]]),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Upstash HTTP ${response.status}`);
  },
};

const supabaseStore: CounterStore = {
  async consume(key, limit, windowSeconds) {
    const supabase = await createServerSupabase();
    if (!supabase) throw new Error("Supabase is not configured");

    const { data, error } = await supabase.rpc("consume_rate_limit_v2", {
      p_key: key,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });
    if (error) throw new Error(error.message);

    const row = (Array.isArray(data) ? data[0] : data) as
      | { remaining?: number; retry_after?: number }
      | null;
    return {
      remaining: Number(row?.remaining ?? 0),
      retryAfterSeconds: Number(row?.retry_after ?? windowSeconds),
    };
  },

  async clear(key) {
    const supabase = await createServerSupabase();
    if (!supabase) throw new Error("Supabase is not configured");
    const { error } = await supabase.rpc("clear_rate_limit", { p_key: key });
    if (error) throw new Error(error.message);
  },
};

const store: CounterStore = UPSTASH_URL && UPSTASH_TOKEN ? upstashStore : supabaseStore;

const limiter = createRateLimiter(store, (error, bucket) => {
  console.error(`rate limit failed (${bucket})`, error);
  // Inert without SENTRY_DSN; still useful once a DSN is set.
  Sentry.captureException(error, { tags: { area: "rate-limit", bucket } });
});

/** Count one attempt against `bucket` for `identifier`. */
export const rateLimit = limiter.limit;

/** Forgets a bucket, e.g. after a correct password, so an attacker cannot keep the owner out. */
export const clearRateLimit = limiter.clear;
