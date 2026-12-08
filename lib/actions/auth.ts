"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/supabase/config";
import { cleanText, validateEmail } from "@/lib/validation";

export type AuthState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  sentTo?: string;
  success?: string;
};

function safeNext(value: FormDataEntryValue | null): string {
  const next = String(value ?? "");
  return next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

export async function requestOtpAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return {
      error:
        "Sign-in needs Supabase. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local and restart.",
    };
  }

  const email = validateEmail(formData.get("email"));
  if (!email) return { fieldErrors: { email: "Enter a valid email address." } };

  // Carry the destination through the emailed link so it survives Supabase's redirect.
  const next = safeNext(formData.get("next"));
  const callback = `${siteUrl()}/auth/callback?next=${encodeURIComponent(next)}`;

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: true,
      emailRedirectTo: callback,
    },
  });

  if (error) {
    if (/rate limit|too many/i.test(error.message)) {
      return { error: "Too many attempts. Please wait a minute and try again." };
    }
    return { error: "We could not send the code. Please try again in a moment." };
  }

  return {
    sentTo: email,
    success: "Check your inbox — tap the sign-in link, or enter the 6-digit code from the email.",
  };
}

export async function verifyOtpAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const supabase = await createServerSupabase();
  if (!supabase) return { error: "Sign-in needs Supabase to be configured." };

  const email = validateEmail(formData.get("email"));
  const token = cleanText(formData.get("token")).replace(/\s/g, "");
  const next = safeNext(formData.get("next"));

  if (!email) return { error: "Start again with your email address." };
  if (!/^\d{6}$/.test(token)) return { fieldErrors: { token: "Enter the 6-digit code from the email." } };

  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error) {
    if (/expired/i.test(error.message)) return { error: "That code has expired. Request a fresh one." };
    return { fieldErrors: { token: "That code did not work. Check the digits and try again." } };
  }

  revalidatePath("/", "layout");
  redirect(next);
}

export async function signOutAction(): Promise<void> {
  const supabase = await createServerSupabase();
  if (supabase) await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
