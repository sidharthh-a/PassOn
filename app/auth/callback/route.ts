import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import { NEXT_COOKIE, RESET_PASSWORD_PATH, safeNextPath } from "@/lib/auth/next";
import { authCookieOptions } from "@/lib/supabase/cookies";

/**
 * OAuth 2.0 landing point. Google sends the visitor back here and Supabase adds
 * `?code=`, which we exchange for a session cookie (PKCE). The destination page
 * comes from a short-lived cookie, so this URL carries no extra parameters of
 * our own.
 *
 * Password reset links land here too: the reset request sets
 * `redirectTo=<site>/auth/callback?next=/reset-password`, so the query wins
 * over any stale cookie and the visitor always reaches the new-password page.
 *
 * `?token_hash=&type=` is still handled for older email links.
 */

const OTP_TYPES = ["signup", "invite", "magiclink", "recovery", "email_change", "email"] as const;
type OtpType = (typeof OTP_TYPES)[number];

function clearNextCookie(response: NextResponse): NextResponse {
  response.cookies.set(NEXT_COOKIE, "", { maxAge: 0, path: "/" });
  return response;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const typeParam = searchParams.get("type");
  const requestedNext = searchParams.get("next");
  // A recovery link must never go to the dashboard, even if a sign-in cookie is set.
  const recovery = typeParam === "recovery" || requestedNext === RESET_PASSWORD_PATH;
  const next = recovery
    ? RESET_PASSWORD_PATH
    : safeNextPath(request.cookies.get(NEXT_COOKIE)?.value ?? requestedNext);

  if (!isSupabaseConfigured()) {
    return clearNextCookie(
      NextResponse.redirect(
        new URL(recovery ? `${RESET_PASSWORD_PATH}?error=link` : "/login?error=not-configured", request.url),
      ),
    );
  }

  // A failed recovery exchange shows the expired-link message on the reset page.
  const failure = () =>
    clearNextCookie(
      NextResponse.redirect(
        new URL(
          recovery ? `${RESET_PASSWORD_PATH}?error=link` : `/login?error=oauth-failed&next=${encodeURIComponent(next)}`,
          request.url,
        ),
      ),
    );

  // Google (or Supabase) reports a cancelled or failed sign-in as query params.
  if (searchParams.get("error") || searchParams.get("error_code")) return failure();

  // Build the redirect up front so session cookies are set on the same response.
  const response = NextResponse.redirect(new URL(next, request.url));

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, authCookieOptions(name, options)),
        );
      },
    },
  });

  const code = searchParams.get("code");
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    return error ? failure() : clearNextCookie(response);
  }

  const tokenHash = searchParams.get("token_hash");
  if (tokenHash) {
    const type: OtpType = OTP_TYPES.includes(typeParam as OtpType) ? (typeParam as OtpType) : "email";
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    return error ? failure() : clearNextCookie(response);
  }

  return failure();
}
