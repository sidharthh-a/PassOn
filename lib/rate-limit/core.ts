import { createHash } from "node:crypto";

/**
 * Fixed-window rate limiting, kept free of Next.js imports so it can be unit
 * tested with plain `node --test`.
 */

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfterSeconds: number;
  /** "limited" = over the quota, "unavailable" = the store failed on a sensitive route. */
  reason?: "limited" | "unavailable";
}

export interface CounterStore {
  consume(
    key: string,
    limit: number,
    windowSeconds: number,
  ): Promise<{ remaining: number; retryAfterSeconds: number }>;
  clear(key: string): Promise<void>;
}

export interface RateLimitOptions {
  /**
   * Sensitive routes (sign-in, reset, contact seller) block when the store is
   * down. Low-risk routes stay open so a database outage cannot lock everyone
   * out of the site.
   */
  failClosed?: boolean;
}

/** Identifiers never leave the process in plain text. */
export function limitKey(bucket: string, identifier: string): string {
  const hash = createHash("sha256").update(identifier.trim().toLowerCase()).digest("hex").slice(0, 40);
  return `passon:rl:${bucket}:${hash}`;
}

export type RateLimitFn = (
  bucket: string,
  identifier: string,
  limit: number,
  windowSeconds: number,
  options?: RateLimitOptions,
) => Promise<RateLimitResult>;

export function createRateLimiter(
  store: CounterStore,
  onError: (error: unknown, bucket: string) => void = () => undefined,
): { limit: RateLimitFn; clear: (bucket: string, identifier: string) => Promise<void> } {
  return {
    async limit(bucket, identifier, limit, windowSeconds, options = {}) {
      const key = limitKey(bucket, identifier);
      try {
        const { remaining, retryAfterSeconds } = await store.consume(key, limit, windowSeconds);
        const blocked = remaining < 0;
        return {
          ok: !blocked,
          remaining: Math.max(0, remaining),
          retryAfterSeconds: blocked ? Math.max(1, retryAfterSeconds) : 0,
          reason: blocked ? "limited" : undefined,
        };
      } catch (error) {
        onError(error, bucket);
        if (options.failClosed) {
          return {
            ok: false,
            remaining: 0,
            retryAfterSeconds: Math.min(windowSeconds, 60),
            reason: "unavailable",
          };
        }
        return { ok: true, remaining: limit, retryAfterSeconds: 0 };
      }
    },

    async clear(bucket, identifier) {
      try {
        await store.clear(limitKey(bucket, identifier));
      } catch {
        // Best effort: a failed clear only means the counter runs its window.
      }
    },
  };
}

/** Shared wording so every limited form explains itself the same way. */
export function rateLimitMessage(result: RateLimitResult): string {
  if (result.reason === "unavailable") {
    return "We could not check this request right now. Please try again in a minute.";
  }
  const minutes = Math.max(1, Math.ceil(result.retryAfterSeconds / 60));
  return `Too many attempts. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`;
}
