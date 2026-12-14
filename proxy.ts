import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import { SESSION_MAX_AGE_SECONDS, authCookieOptions } from "@/lib/supabase/cookies";

/**
 * Refreshes the Supabase auth cookie on navigation so sessions do not
 * silently expire. No-ops when the project is not configured yet.
 *
 * Next.js registers this file as the Node.js proxy. Its matcher entries must
 * not end in `$`: Next.js escapes the whole source into its own anchored
 * regexp, so a trailing `$` becomes a literal dollar sign and no path matches.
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
    await supabase.auth.getUser();
  } catch {
    // Ignore network hiccups — the page-level auth checks still apply.
  }

  return response;
}

export const config = {
  matcher: [
    // No trailing `$` here — see the note above the function.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
