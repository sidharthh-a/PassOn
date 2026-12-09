/**
 * Post-sign-in destination, carried in a short-lived cookie.
 *
 * The OAuth redirect URI must stay clean (`/auth/callback` with no query), so
 * the destination travels beside it rather than inside it.
 */
export const NEXT_COOKIE = "passon_next";

/** Long enough to finish a Google sign-in, short enough to not linger. */
export const NEXT_COOKIE_MAX_AGE = 600;

/** Accept same-site absolute paths only, so the cookie cannot send users off-site. */
export function safeNextPath(value: unknown): string {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}
