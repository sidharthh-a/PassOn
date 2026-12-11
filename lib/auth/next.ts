/**
 * Post-sign-in destination, carried in a short-lived cookie.
 *
 * The OAuth redirect URI must stay clean (`/auth/callback` with no query), so
 * the destination travels beside it rather than inside it.
 */
export const NEXT_COOKIE = "passon_next";

/** Long enough to finish a Google sign-in, short enough to not linger. */
export const NEXT_COOKIE_MAX_AGE = 600;

/** Set by a rate-limited action; the proxy turns it into a Retry-After header. */
export const RETRY_AFTER_COOKIE = "passon_retry_after";

/**
 * Only pages the site itself owns are accepted. A prefix list beats a "starts
 * with a slash" rule because it also rejects encoded and protocol-relative
 * tricks, and it never sends a fresh sign-in somewhere unexpected.
 */
const ALLOWED_PREFIXES = [
  "/dashboard",
  "/browse",
  "/listings",
  "/admin",
  "/safety",
  "/privacy",
  "/terms",
  "/about",
] as const;

const DEFAULT_NEXT = "/dashboard";

/** Accept an allowlisted same-site path, or fall back to the dashboard. */
export function safeNextPath(value: unknown): string {
  if (typeof value !== "string") return DEFAULT_NEXT;

  const next = value.trim();
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return DEFAULT_NEXT;
  // %2f%2f and similar encoded forms could be read as protocol-relative.
  if (/%2f|%5c/i.test(next)) return DEFAULT_NEXT;
  if (next.includes("?") && !/^\/listings\/[0-9a-f-]{36}(\?|$)/i.test(next)) return DEFAULT_NEXT;

  const path = next.split(/[?#]/)[0];
  if (path === "/") return DEFAULT_NEXT;

  return ALLOWED_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))
    ? next
    : DEFAULT_NEXT;
}
