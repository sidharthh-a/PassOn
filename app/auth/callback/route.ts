import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/config";

/**
 * Landing point for the sign-in link inside the OTP email.
 *
 * Supabase redirects here with either `?code=` (PKCE, what our clients use) or
 * `?token_hash=&type=`. Both are exchanged for a session cookie before we send
 * the visitor on to their page. The 6-digit code path is handled by the login
 * page's server action instead.
 */

const OTP_TYPES = ["signup", "invite", "magiclink", "recovery", "email_change", "email"] as const;
type OtpType = (typeof OTP_TYPES)[number];

function safeNext(value: string | null): string {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/dashboard";
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const next = safeNext(searchParams.get("next"));

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(new URL("/login?error=not-configured", request.url));
  }

  const failure = () => NextResponse.redirect(new URL("/login?error=link-failed", request.url));

  // Supabase reports expired/used links (and cancelled signups) as query params.
  if (searchParams.get("error") || searchParams.get("error_code")) return failure();

  // Build the redirect up front so session cookies are set on the same response.
  const response = NextResponse.redirect(new URL(next, request.url));

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const code = searchParams.get("code");
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    return error ? failure() : response;
  }

  const tokenHash = searchParams.get("token_hash");
  if (tokenHash) {
    const typeParam = searchParams.get("type");
    const type: OtpType = OTP_TYPES.includes(typeParam as OtpType) ? (typeParam as OtpType) : "email";
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    return error ? failure() : response;
  }

  return failure();
}
