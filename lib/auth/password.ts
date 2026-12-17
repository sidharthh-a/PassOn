import { revalidatePath } from "next/cache";
import type { AuthError } from "@supabase/supabase-js";
import { timed } from "@/lib/perf";
import { createServerSupabase } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/supabase/config";
import { RESET_PASSWORD_PATH, safeNextPath } from "@/lib/auth/next";
import { clientIp } from "@/lib/request";
import { clearRateLimit, rateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { validateEmail } from "@/lib/validation";

/**
 * The password flows answer over a route handler instead of a Server Action so
 * a blocked attempt can return HTTP 429 with a real Retry-After header on the
 * reply itself. The messages are unchanged.
 */

export type PasswordAuthState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  retryAfterSeconds?: number;
};

export type ResetRequestState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  /** True once the request is accepted; the form never shows the address back. */
  sent?: boolean;
  retryAfterSeconds?: number;
};

export type FlowResult = {
  state: Record<string, unknown>;
  /** Set only when a limit stopped the attempt; the route turns it into a 429. */
  retryAfterSeconds?: number;
  /** Where to go after a success; the browser navigates here. */
  redirectTo?: string;
};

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

function blocked(result: { retryAfterSeconds: number; error: string }): FlowResult {
  const retryAfterSeconds = Math.max(1, Math.ceil(result.retryAfterSeconds));
  return {
    state: { error: result.error, retryAfterSeconds },
    retryAfterSeconds,
  };
}

/**
 * Email and password. Supabase auto-confirms signups, so a new account is
 * usable at once and no email has to be delivered.
 *
 * Two separate buckets run on every attempt: one per email address and one per
 * network address. The address bucket only fills after 20 wrong passwords and
 * is cleared by a correct one, so one noisy attacker cannot lock the owner out.
 */
export async function attemptPasswordAuth(formData: FormData): Promise<FlowResult> {
  const next = safeNextPath(formData.get("next"));
  const mode = formData.get("mode") === "signup" ? "signup" : "signin";
  const email = validateEmail(formData.get("email"));
  const password = String(formData.get("password") ?? "");

  const fieldErrors: Record<string, string> = {};
  if (!email) fieldErrors.email = "Enter a valid email address.";
  if (password.length < 8) fieldErrors.password = "Use at least 8 characters.";
  else if (password.length > 72) fieldErrors.password = "Keep the password under 72 characters.";
  if (Object.keys(fieldErrors).length > 0) return { state: { fieldErrors } };

  const ip = await clientIp();
  const ipWindow = mode === "signup" ? 3600 : 900;

  const perIp = await rateLimit(
    mode === "signup" ? "signup-ip" : "login-ip",
    ip,
    mode === "signup" ? 10 : 8,
    ipWindow,
    { failClosed: true },
  );
  if (!perIp.ok) {
    return blocked({ retryAfterSeconds: perIp.retryAfterSeconds, error: rateLimitMessage(perIp) });
  }

  const perEmail = await rateLimit(
    mode === "signup" ? "signup-email" : "login-email",
    email!,
    mode === "signup" ? 5 : 20,
    mode === "signup" ? 3600 : 900,
    { failClosed: true },
  );
  if (!perEmail.ok) {
    return blocked({ retryAfterSeconds: perEmail.retryAfterSeconds, error: rateLimitMessage(perEmail) });
  }

  const supabase = await createServerSupabase();
  if (!supabase) return { state: { error: "Sign-in needs Supabase to be configured." } };

  if (mode === "signup") {
    const { data, error } = await timed("auth.signUp", () => supabase.auth.signUp({ email: email!, password }));
    if (error) {
      const code = authProblem(error);
      if (code === "user_already_exists" || code === "email_exists") {
        return { state: { fieldErrors: { email: "This email already has an account. Sign in instead." } } };
      }
      if (isTooMany(error)) return { state: { error: "Too many attempts. Wait a minute and try again." } };
      if (code === "weak_password" || code === "validation_failed") {
        return {
          state: { fieldErrors: { password: "That password was not accepted. Use at least 8 characters." } },
        };
      }
      return { state: { error: "We could not create your account. Please try again." } };
    }
    if (!data.session) {
      return {
        state: { fieldErrors: { email: "This email needs confirmation. Try signing in, or use another address." } },
      };
    }
    revalidatePath("/", "layout");
    return { state: {}, redirectTo: next };
  }

  const { error } = await timed("auth.signInWithPassword", () =>
    supabase.auth.signInWithPassword({ email: email!, password }),
  );
  if (error) {
    const code = authProblem(error);
    if (code === "invalid_credentials" || error.status === 400) {
      return { state: { error: "That email or password is wrong." } };
    }
    if (code === "email_not_confirmed") return { state: { error: "This email is not confirmed yet." } };
    if (isTooMany(error)) return { state: { error: "Too many attempts. Wait a minute and try again." } };
    return { state: { error: "We could not sign you in. Please try again." } };
  }

  // Correct password: forget the address bucket so earlier noise cannot bite.
  await clearRateLimit("login-email", email!);
  revalidatePath("/", "layout");
  return { state: {}, redirectTo: next };
}

/**
 * Sends a recovery link. The reply is the same whether or not the address has an
 * account, so the form cannot be used to check which emails are registered.
 */
export async function attemptResetRequest(formData: FormData): Promise<FlowResult> {
  const email = validateEmail(formData.get("email"));
  if (!email) return { state: { fieldErrors: { email: "Enter a valid email address." } } };

  const ip = await clientIp();
  const perEmail = await rateLimit("reset-email", email, 3, 3600, { failClosed: true });
  if (!perEmail.ok) {
    return blocked({ retryAfterSeconds: perEmail.retryAfterSeconds, error: rateLimitMessage(perEmail) });
  }

  const perIp = await rateLimit("reset-ip", ip, 10, 3600, { failClosed: true });
  if (!perIp.ok) {
    return blocked({ retryAfterSeconds: perIp.retryAfterSeconds, error: rateLimitMessage(perIp) });
  }

  const supabase = await createServerSupabase();
  if (!supabase) return { state: { error: "Password reset needs Supabase to be configured." } };

  // Supabase sends the visitor to the callback first, and the callback always
  // forwards recovery links to the new-password page.
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl()}/auth/callback?next=${RESET_PASSWORD_PATH}`,
  });

  if (error && isTooMany(error)) {
    return { state: { error: "Too many requests. Wait a minute and try again." } };
  }

  // Same reply whether or not the address has an account.
  return { state: { sent: true } };
}

/** Sets a new password while the recovery link's session is active. */
export async function attemptPasswordUpdate(formData: FormData): Promise<FlowResult> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const fieldErrors: Record<string, string> = {};
  if (password.length < 8) fieldErrors.password = "Use at least 8 characters.";
  else if (password.length > 72) fieldErrors.password = "Keep the password under 72 characters.";
  if (!fieldErrors.password && password !== confirm) fieldErrors.confirm = "The two passwords do not match.";
  if (Object.keys(fieldErrors).length > 0) return { state: { fieldErrors } };

  const supabase = await createServerSupabase();
  if (!supabase) return { state: { error: "Password reset needs Supabase to be configured." } };

  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    return { state: { error: "That reset link has expired. Ask for a new link." } };
  }

  const attempt = await rateLimit("password-change", data.user.id, 10, 3600, { failClosed: true });
  if (!attempt.ok) {
    return blocked({ retryAfterSeconds: attempt.retryAfterSeconds, error: rateLimitMessage(attempt) });
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    const code = authProblem(error);
    if (code === "same_password") return { state: { error: "Choose a password you have not used here before." } };
    if (code === "weak_password") {
      return { state: { fieldErrors: { password: "That password was not accepted. Use at least 8 characters." } } };
    }
    return { state: { error: "We could not save your password. Please try again." } };
  }

  // Keep this device signed in; end sessions on every other device.
  const { error: othersError } = await supabase.auth.signOut({ scope: "others" });
  if (othersError && othersError.status !== 403) {
    console.error("signOut others failed", othersError.message);
  }

  revalidatePath("/", "layout");
  return { state: {}, redirectTo: "/dashboard" };
}
