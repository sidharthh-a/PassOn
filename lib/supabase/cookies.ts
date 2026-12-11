/**
 * Session cookie lifetime, in seconds: 30 days.
 *
 * @supabase/ssr hardcodes `maxAge: 400 days` on every session cookie it writes
 * (see DEFAULT_COOKIE_OPTIONS in the package), so the `maxAge` we pass in
 * `cookieOptions` is ignored on writes. Every place the site writes a Supabase
 * cookie runs the options through `sessionCookieOptions()` so the browser
 * really drops the session after 30 days, as /privacy says.
 *
 * A removal (maxAge 0) must stay 0, or sign-out would stop working.
 */
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export function sessionCookieOptions<T extends { maxAge?: number }>(options: T): T {
  if (options.maxAge === 0) return options;
  return { ...options, maxAge: SESSION_MAX_AGE_SECONDS };
}
