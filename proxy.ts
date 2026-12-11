import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import { RETRY_AFTER_COOKIE } from "@/lib/auth/next";
import { SESSION_MAX_AGE_SECONDS, sessionCookieOptions } from "@/lib/supabase/cookies";

/**
 * Copies the wait set by a rate-limited action into a real Retry-After header,
 * then clears the helper cookie.
 */
function withRetryAfter(request: NextRequest, response: NextResponse): NextResponse {
  const seconds = request.cookies.get(RETRY_AFTER_COOKIE)?.value;
  if (seconds && /^\d+$/.test(seconds)) {
    response.headers.set("Retry-After", seconds);
    response.cookies.set(RETRY_AFTER_COOKIE, "", { maxAge: 0, path: "/" });
  }
  return response;
}

/**
 * Refreshes the Supabase auth cookie on navigation so sessions do not
 * silently expire. No-ops when the project is not configured yet.
 */
export async function proxy(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return withRetryAfter(request, NextResponse.next({ request }));
  }

  let response = NextResponse.next({ request });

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
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, sessionCookieOptions(options)),
        );
      },
    },
  });

  try {
    await supabase.auth.getUser();
  } catch {
    // Ignore network hiccups — the page-level auth checks still apply.
  }

  return withRetryAfter(request, response);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
