"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/supabase/config";
import { NEXT_COOKIE, NEXT_COOKIE_MAX_AGE, safeNextPath } from "@/lib/auth/next";

/**
 * Google OAuth 2.0, kept as a second option. New users get an account on first
 * sign-in, so login and signup are the same button.
 */
export async function signInWithGoogleAction(formData: FormData): Promise<void> {
  const next = safeNextPath(formData.get("next"));

  const supabase = await createServerSupabase();
  if (!supabase) redirect("/login?error=not-configured");

  // Remember where to land after Google sends the visitor back.
  const cookieStore = await cookies();
  cookieStore.set(NEXT_COOKIE, next, {
    maxAge: NEXT_COOKIE_MAX_AGE,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${siteUrl()}/auth/callback` },
  });

  if (error || !data.url) {
    cookieStore.delete(NEXT_COOKIE);
    redirect("/login?error=oauth-unavailable");
  }

  redirect(data.url);
}

export async function signOutAction(): Promise<void> {
  const supabase = await createServerSupabase();
  if (supabase) await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
