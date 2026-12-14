import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import {
  SESSION_MAX_AGE_SECONDS,
  VERIFIER_MAX_AGE_SECONDS,
  authCookieOptions,
  isVerifierCookie,
} from "@/lib/supabase/cookies";

/**
 * Refreshes the Supabase auth cookie on navigation so sessions do not
 * silently expire. No-ops when the project is not configured yet.
 */
export async function proxy(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });
  // Cookies the library writes on this pass already carry a clamped lifetime.
  const fresh = new Set<string>();

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookieOptions: {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: SESSION_MAX_AGE_SECONDS,
    },
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          fresh.add(name);
          response.cookies.set(name, value, authCookieOptions(name, options));
        });
      },
    },
  });

  try {
    await supabase.auth.getUser();
  } catch {
    // Ignore network hiccups — the page-level auth checks still apply.
  }

  // A code verifier written before this rule existed keeps its 400-day expiry
  // until something rewrites it. Rewrite the value with the short lifetime so
  // old cookies die too. The value stays, so a sign-in in flight still works.
  request.cookies
    .getAll()
    .filter((cookie) => isVerifierCookie(cookie.name) && !fresh.has(cookie.name))
    .forEach((cookie) => {
      response.cookies.set(cookie.name, cookie.value, {
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: VERIFIER_MAX_AGE_SECONDS,
      });
    });

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)$",
  ],
};
