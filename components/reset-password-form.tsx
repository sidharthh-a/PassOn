"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { updatePasswordAction, type UpdatePasswordState } from "@/lib/actions/auth";
import { CheckCircleIcon } from "./icons";
import { SubmitButton } from "./submit-button";

const initialState: UpdatePasswordState = {};
/** Time the "Password updated" confirmation stays on screen before the redirect. */
const REDIRECT_DELAY_MS = 1100;

/** Sets a new password for the account in the recovery session. */
export function ResetPasswordForm() {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(updatePasswordAction, initialState);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
  const redirectTimer = useRef<number | undefined>(undefined);

  const errors = { ...state.fieldErrors, ...clientErrors };
  const success = Boolean(state.success);

  useEffect(() => {
    if (!success) return;
    redirectTimer.current = window.setTimeout(() => {
      router.replace(state.redirectTo ?? "/dashboard");
      router.refresh();
    }, REDIRECT_DELAY_MS);
    return () => window.clearTimeout(redirectTimer.current);
  }, [success, state.redirectTo, router]);

  return (
    <form
      action={formAction}
      noValidate
      onSubmit={(event) => {
        const form = event.currentTarget;
        const data = new FormData(form);
        const next = String(data.get("password") ?? "");
        const repeat = String(data.get("confirm") ?? "");
        const found: Record<string, string> = {};
        if (next.length < 8) found.password = "Use at least 8 characters.";
        else if (next.length > 72) found.password = "Keep the password under 72 characters.";
        if (!found.password && next !== repeat) found.confirm = "The two passwords do not match.";
        setClientErrors(found);
        if (Object.keys(found).length > 0) event.preventDefault();
      }}
      className="space-y-4"
    >
      <div>
        <label htmlFor="password" className="label">
          New password
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={72}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="At least 8 characters"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "password-error" : "password-hint"}
            className="input pr-16"
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute top-1/2 right-1 -translate-y-1/2 rounded-full px-3 py-2 text-xs text-muted transition hover:text-ink"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
        {errors.password ? (
          <p id="password-error" className="error-text" role="alert">
            {errors.password}
          </p>
        ) : (
          <p id="password-hint" className="hint">
            Use at least 8 characters. We store your password scrambled and never see it.
          </p>
        )}
      </div>

      <div>
        <label htmlFor="confirm" className="label">
          Confirm new password
        </label>
        <div className="relative">
          <input
            id="confirm"
            name="confirm"
            type={showConfirm ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={72}
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            placeholder="Type it again"
            aria-invalid={Boolean(errors.confirm)}
            aria-describedby={errors.confirm ? "confirm-error" : undefined}
            className="input pr-16"
          />
          <button
            type="button"
            onClick={() => setShowConfirm((value) => !value)}
            aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
            aria-pressed={showConfirm}
            className="absolute top-1/2 right-1 -translate-y-1/2 rounded-full px-3 py-2 text-xs text-muted transition hover:text-ink"
          >
            {showConfirm ? "Hide" : "Show"}
          </button>
        </div>
        {errors.confirm && (
          <p id="confirm-error" className="error-text" role="alert">
            {errors.confirm}
          </p>
        )}
      </div>

      {state.error && (
        <p className="text-sm text-danger" role="alert">
          {state.error}
        </p>
      )}

      {success && (
        <p className="flex items-center gap-1.5 text-sm font-medium text-success" role="status" aria-live="polite">
          <CheckCircleIcon className="size-4 shrink-0" aria-hidden />
          Password updated. Taking you to your dashboard…
        </p>
      )}

      <SubmitButton
        idle="Save new password"
        pendingLabel="Saving…"
        successLabel="Password updated"
        pending={pending}
        success={success}
        fullWidth
      />
    </form>
  );
}
