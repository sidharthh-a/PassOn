"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/supabase/config";
import { NEXT_COOKIE, NEXT_COOKIE_MAX_AGE, safeNextPath } from "@/lib/auth/next";
import { validateEmail } from "@/lib/validation";

export type PasswordAuthState = {
  error?: string;
  fieldErrors?: Record<string, string>;
};

function finish(next: string): never {
  revalidatePath("/", "layout");
  redirect(next);
}

/**
 * Email and password. Supabase auto-confirms signups, so a new account is
 * usable at once and no email has to be delivered.
 */
export async function passwordAuthAction(
  _prev: PasswordAuthState,
  formData: FormData,
): Promise<PasswordAuthState> {
  const next = safeNextPath(formData.get("next"));
  const mode = formData.get("mode") === "signup" ? "signup" : "signin";
  const email = validateEmail(formData.get("email"));
  const password = String(formData.get("password") ?? "");

  const fieldErrors: Record<string, string> = {};
  if (!email) fieldErrors.email = "Enter a valid email address.";
  if (password.length < 8) fieldErrors.password = "Use at least 8 characters.";
  else if (password.length > 72) fieldErrors.password = "Keep the password under 72 characters.";
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  const supabase = await createServerSupabase();
  if (!supabase) return { error: "Sign-in needs Supabase to be configured." };

  if (mode === "signup") {
    const { data, error } = await supabase.auth.signUp({ email: email!, password });
    if (error) {
      if (/already registered|already exists/i.test(error.message)) {
        return { fieldErrors: { email: "This email already has an account. Sign in instead." } };
      }
      if (/rate limit|too many/i.test(error.message)) {
        return { error: "Too many attempts. Wait a minute and try again." };
      }
      if (/password/i.test(error.message)) {
        return { fieldErrors: { password: "That password was not accepted. Use at least 8 characters." } };
      }
      return { error: "We could not create your account. Please try again." };
    }
    if (!data.session) {
      return { fieldErrors: { email: "This email needs confirmation. Try signing in, or use another address." } };
    }
    finish(next);
  }

  const { error } = await supabase.auth.signInWithPassword({ email: email!, password });
  if (error) {
    if (/invalid login/i.test(error.message)) return { error: "That email or password is wrong." };
    if (/email not confirmed/i.test(error.message)) return { error: "This email is not confirmed yet." };
    if (/rate limit|too many/i.test(error.message)) {
      return { error: "Too many attempts. Wait a minute and try again." };
    }
    return { error: "We could not sign you in. Please try again." };
  }

  finish(next);
}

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
