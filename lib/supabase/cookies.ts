/**
 * Cookie lifetimes, in seconds.
 *
 * @supabase/ssr hardcodes `maxAge: 400 days` on every cookie it writes (see
 * DEFAULT_COOKIE_OPTIONS in the package), so the `maxAge` we pass in
 * `cookieOptions` is ignored on writes. Every place the site writes a Supabase
 * cookie runs the name and options through `authCookieOptions()` so the browser
 * drops them when the site says it will.
 *
 * Two kinds of cookie come from the library:
 * - the session cookie, which /privacy says lasts 30 days, and
 * - the PKCE code verifier, which is only useful for the few minutes between
 *   leaving for Google and coming back, so it gets 10 minutes.
 *
 * A removal (maxAge 0) must stay 0, or sign-out would stop working.
 */
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

/** A sign-in round trip through Google takes seconds, not days. */
export const VERIFIER_MAX_AGE_SECONDS = 60 * 10;

/** Code verifier cookies end in `-auth-token-code-verifier`. */
export function isVerifierCookie(name: string): boolean {
  return name.endsWith("-code-verifier");
}

export function authCookieOptions<T extends { maxAge?: number }>(name: string, options: T): T {
  if (options.maxAge === 0) return options;
  return { ...options, maxAge: isVerifierCookie(name) ? VERIFIER_MAX_AGE_SECONDS : SESSION_MAX_AGE_SECONDS };
}
