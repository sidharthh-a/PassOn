import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { isSupabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "./config";
import { SESSION_MAX_AGE_SECONDS, sessionCookieOptions } from "./cookies";

/**
 * Server-side Supabase client (Server Components, Server Actions, Route Handlers).
 * Returns null when the project has not been connected to Supabase yet.
 */
export async function createServerSupabase(): Promise<SupabaseClient | null> {
  if (!isSupabaseConfigured()) return null;

  const cookieStore = await cookies();

  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    // Sessions are read only by the server, so the cookie is HttpOnly. Secure
    // and SameSite=lax stop it travelling over plain HTTP or from another site.
    // maxAge here is a fallback; the library replaces it on write, so setAll
    // clamps the real lifetime to SESSION_MAX_AGE_SECONDS.
    cookieOptions: {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: SESSION_MAX_AGE_SECONDS,
    },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, sessionCookieOptions(options));
          });
        } catch {
          // Called from a Server Component: the proxy refreshes the session for us.
        }
      },
    },
  });
}

/** Current signed-in user, or null. Never throws when Supabase is unconfigured. */
export async function getCurrentUser() {
  const supabase = await createServerSupabase();
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getUser();
    return data.user ?? null;
  } catch {
    return null;
  }
}
