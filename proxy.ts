import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import { timed } from "@/lib/perf";
import { SESSION_MAX_AGE_SECONDS, authCookieOptions } from "@/lib/supabase/cookies";

/**
 * Refreshes the Supabase auth cookie before it expires. No-ops when the
 * project is not configured yet.
 *
 * It only runs where a session is actually needed (the dashboard and the
 * sign-in page). Public pages — /, /safety, /browse and the rest — skip
 * this network round trip, which keeps tab navigation fast.
 *
 * Next.js registers this file as the Node.js proxy. Matcher entries must not
 * end in `$`: Next.js escapes the whole source into its own anchored regexp,
 * so a trailing `$` becomes a literal dollar sign and no path matches.
 */
export default async function proxy(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.next({ request });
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
          response.cookies.set(name, value, authCookieOptions(name, options)),
        );
      },
    },
  });

  try {
    // getClaims() verifies the cookie's JWT locally when the project signs with
    // an asymmetric key, and refreshes an expired session through getSession().
    // This proxy runs before every /dashboard request, so avoiding an Auth
    // round trip here removes ~220-800 ms from each navigation and prefetch.
    await timed("proxy.getClaims", () => supabase.auth.getClaims());
  } catch {
    // Ignore network hiccups — the page-level auth checks still apply.
  }

  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/login"],
};
