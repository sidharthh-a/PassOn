import { createHash } from "node:crypto";
import { createServerSupabase } from "./supabase/server";

/**
 * Fixed-window rate limiting with two backends:
 *
 *  1. Upstash Redis over its REST API, when UPSTASH_REDIS_REST_URL and
 *     UPSTASH_REDIS_REST_TOKEN are set (no extra dependency).
 *  2. A Supabase counter table (consume_rate_limit), so the limit still works
 *     before Upstash is connected.
 *
 * Identifiers are hashed before they leave the process, so an email address or
 * IP is never stored in plain text in either store.
 */

const UPSTASH_URL = (process.env.UPSTASH_REDIS_REST_URL ?? "").replace(/\/$/, "");
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN ?? "";

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

function limitKey(bucket: string, identifier: string): string {
  const hash = createHash("sha256").update(identifier.trim().toLowerCase()).digest("hex").slice(0, 40);
  return `passon:rl:${bucket}:${hash}`;
}

async function upstashLimit(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult> {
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
  const remaining = limit - count;

  return {
    ok: remaining >= 0,
    remaining: Math.max(0, remaining),
    retryAfterSeconds: remaining >= 0 ? 0 : ttl > 0 ? ttl : windowSeconds,
  };
}

async function supabaseLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const supabase = await createServerSupabase();
  if (!supabase) throw new Error("Supabase is not configured");

  const { data, error } = await supabase.rpc("consume_rate_limit", {
    p_key: key,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) throw new Error(error.message);

  const remaining = typeof data === "number" ? data : 0;
  return {
    ok: remaining >= 0,
    remaining: Math.max(0, remaining),
    retryAfterSeconds: remaining >= 0 ? 0 : windowSeconds,
  };
}

/**
 * Count one attempt against `bucket` for `identifier`.
 * Fails open (with a log) when both stores are down: a database outage must not
 * lock every student out of the site.
 */
export async function rateLimit(
  bucket: string,
  identifier: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const key = limitKey(bucket, identifier);

  if (UPSTASH_URL && UPSTASH_TOKEN) {
    try {
      return await upstashLimit(key, limit, windowSeconds);
    } catch (error) {
      console.error("rate limit (upstash) failed", error);
    }
  }

  try {
    return await supabaseLimit(key, limit, windowSeconds);
  } catch (error) {
    console.error("rate limit (supabase) failed", error);
    return { ok: true, remaining: limit, retryAfterSeconds: 0 };
  }
}

/** Shared wording so every limited form explains itself the same way. */
export function rateLimitMessage(result: RateLimitResult): string {
  const minutes = Math.max(1, Math.ceil(result.retryAfterSeconds / 60));
  return `Too many attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`;
}
