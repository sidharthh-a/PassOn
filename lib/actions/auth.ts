"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { AuthError } from "@supabase/supabase-js";
import { createServerSupabase } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/supabase/config";
import { NEXT_COOKIE, NEXT_COOKIE_MAX_AGE, safeNextPath } from "@/lib/auth/next";
import { clientIp, setRetryAfter } from "@/lib/request";
import { clearRateLimit, rateLimit, rateLimitMessage, type RateLimitResult } from "@/lib/rate-limit";
import { validateEmail } from "@/lib/validation";

export type PasswordAuthState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  retryAfterSeconds?: number;
};

export type ResetRequestState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  sentTo?: string;
  retryAfterSeconds?: number;
};

function finish(next: string): never {
  revalidatePath("/", "layout");
  redirect(next);
}

/**
 * Supabase reports auth failures with a stable `code` plus a status. Prefer the
 * code over matching the message text, which can change.
 */
function authProblem(error: AuthError): string | undefined {
  return error.code ?? undefined;
}

function isTooMany(error: AuthError): boolean {
  const code = authProblem(error);
  return (
    code === "over_request_rate_limit" ||
    code === "over_email_send_rate_limit" ||
    code === "rate_limit_exceeded" ||
    error.status === 429
  );
}

async function blocked(
  result: RateLimitResult,
): Promise<{ error: string; retryAfterSeconds: number }> {
  await setRetryAfter(result.retryAfterSeconds);
  return { error: rateLimitMessage(result), retryAfterSeconds: result.retryAfterSeconds };
}

/**
 * Email and password. Supabase auto-confirms signups, so a new account is
 * usable at once and no email has to be delivered.
 *
 * Two separate buckets run on every attempt: one per email address and one per
 * network address. The address bucket only fills after 20 wrong passwords and
 * is cleared by a correct one, so one noisy attacker cannot lock the owner out.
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

  const ip = await clientIp();
  const ipWindow = mode === "signup" ? 3600 : 900;

  const perIp = await rateLimit(
    mode === "signup" ? "signup-ip" : "login-ip",
    ip,
    mode === "signup" ? 10 : 8,
    ipWindow,
    { failClosed: true },
  );
  if (!perIp.ok) return blocked(perIp);

  const perEmail = await rateLimit(
    mode === "signup" ? "signup-email" : "login-email",
    email!,
    mode === "signup" ? 5 : 20,
    mode === "signup" ? 3600 : 900,
    { failClosed: true },
  );
  if (!perEmail.ok) return blocked(perEmail);

  const supabase = await createServerSupabase();
  if (!supabase) return { error: "Sign-in needs Supabase to be configured." };

  if (mode === "signup") {
    const { data, error } = await supabase.auth.signUp({ email: email!, password });
    if (error) {
      const code = authProblem(error);
      if (code === "user_already_exists" || code === "email_exists") {
        return { fieldErrors: { email: "This email already has an account. Sign in instead." } };
      }
      if (isTooMany(error)) return { error: "Too many attempts. Wait a minute and try again." };
      if (code === "weak_password" || code === "validation_failed") {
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
    const code = authProblem(error);
    if (code === "invalid_credentials" || error.status === 400) {
      return { error: "That email or password is wrong." };
    }
    if (code === "email_not_confirmed") return { error: "This email is not confirmed yet." };
    if (isTooMany(error)) return { error: "Too many attempts. Wait a minute and try again." };
    return { error: "We could not sign you in. Please try again." };
  }

  // Correct password: forget the address bucket so earlier noise cannot bite.
  await clearRateLimit("login-email", email!);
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

/**
 * Sends a recovery link. The reply is the same whether or not the address has an
 * account, so the form cannot be used to check which emails are registered.
 */
export async function requestPasswordResetAction(
  _prev: ResetRequestState,
  formData: FormData,
): Promise<ResetRequestState> {
  const email = validateEmail(formData.get("email"));
  if (!email) return { fieldErrors: { email: "Enter a valid email address." } };

  const ip = await clientIp();
  const perEmail = await rateLimit("reset-email", email, 3, 3600, { failClosed: true });
  if (!perEmail.ok) return blocked(perEmail);

  const perIp = await rateLimit("reset-ip", ip, 10, 3600, { failClosed: true });
  if (!perIp.ok) return blocked(perIp);

  const supabase = await createServerSupabase();
  if (!supabase) return { error: "Password reset needs Supabase to be configured." };

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl()}/auth/callback?next=/reset-password`,
  });

  if (error && isTooMany(error)) {
    return { error: "Too many requests. Wait a minute and try again." };
  }

  return { sentTo: email };
}

/** Sets a new password while the recovery link's session is active. */
export async function updatePasswordAction(
  _prev: PasswordAuthState,
  formData: FormData,
): Promise<PasswordAuthState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const fieldErrors: Record<string, string> = {};
  if (password.length < 8) fieldErrors.password = "Use at least 8 characters.";
  else if (password.length > 72) fieldErrors.password = "Keep the password under 72 characters.";
  if (!fieldErrors.password && password !== confirm) fieldErrors.confirm = "The two passwords do not match.";
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  const supabase = await createServerSupabase();
  if (!supabase) return { error: "Password reset needs Supabase to be configured." };

  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    return { error: "That reset link has expired. Ask for a new link." };
  }

  const attempt = await rateLimit("password-change", data.user.id, 10, 3600, { failClosed: true });
  if (!attempt.ok) return blocked(attempt);

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    const code = authProblem(error);
    if (code === "same_password") return { error: "Choose a password you have not used here before." };
    if (code === "weak_password") {
      return { fieldErrors: { password: "That password was not accepted. Use at least 8 characters." } };
    }
    return { error: "We could not save your password. Please try again." };
  }

  finish("/dashboard");
}

export async function signOutAction(): Promise<void> {
  const supabase = await createServerSupabase();
  if (supabase) await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
