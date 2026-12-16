import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { cache } from "react";
import { timed } from "@/lib/perf";
import { isSupabaseConfigured, SUPABASE_ANON_KEY, SUPABASE_URL } from "./config";
import { SESSION_MAX_AGE_SECONDS, authCookieOptions } from "./cookies";

/**
 * Server-side Supabase client (Server Components, Server Actions, Route Handlers).
 * Returns null when the project has not been connected to Supabase yet.
 *
 * Wrapped in React `cache()` so every call inside one request shares a single
 * client instead of building a new one per helper call.
 */
export const createServerSupabase = cache(async (): Promise<SupabaseClient | null> => {
  if (!isSupabaseConfigured()) return null;

  const cookieStore = await cookies();

  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    // Sessions are read only by the server, so the cookie is HttpOnly. Secure
    // and SameSite=lax stop it travelling over plain HTTP or from another site.
    // maxAge here is a fallback; the library replaces it on write, so setAll
    // clamps the real lifetime with authCookieOptions().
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
            cookieStore.set(name, value, authCookieOptions(name, options));
          });
        } catch {
          // Called from a Server Component: the proxy refreshes the session for us.
        }
      },
    },
  });
});

/**
 * Cookie-less client for public reads (feed, live count, listing pages).
 * It never reads cookies, so a page that only needs public data can stay
 * static or cacheable.
 */
export const createPublicSupabase = cache((): SupabaseClient | null => {
  if (!isSupabaseConfigured()) return null;
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
});

/** Current signed-in user, or null. Never throws when Supabase is unconfigured. */
export const getCurrentUser = cache(async () => {
  const supabase = await createServerSupabase();
  if (!supabase) return null;
  try {
    const { data } = await timed("auth.getUser", () => supabase.auth.getUser());
    return data.user ?? null;
  } catch {
    return null;
  }
});
