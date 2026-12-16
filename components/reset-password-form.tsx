"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { PasswordAuthState } from "@/lib/auth/password";

const initialState: PasswordAuthState = {};

/** Sets a password for the account in the recovery session. */
export function ResetPasswordForm() {
  const router = useRouter();
  const [state, setState] = useState<PasswordAuthState>(initialState);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = new FormData(event.currentTarget);
    setPending(true);
    setState(initialState);
    try {
      const response = await fetch("/api/auth/update-password", {
        method: "POST",
        body,
        headers: { Accept: "application/json" },
      });
      const data = (await response.json()) as PasswordAuthState & { redirectTo?: string };
      if (response.ok && data.redirectTo) {
        router.replace(data.redirectTo);
        router.refresh();
        return;
      }
      setState(data);
    } catch {
      setState({ error: "We could not reach the site. Check your connection and try again." });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="password" className="label">
          New password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={72}
          placeholder="At least 8 characters"
          aria-invalid={Boolean(state.fieldErrors?.password)}
          aria-describedby={state.fieldErrors?.password ? "password-error" : "password-hint"}
          className="input"
        />
        {state.fieldErrors?.password ? (
          <p id="password-error" className="error-text" role="alert">
            {state.fieldErrors.password}
          </p>
        ) : (
          <p id="password-hint" className="hint">
            We store your password scrambled. We never see it.
          </p>
        )}
      </div>

      <div>
        <label htmlFor="confirm" className="label">
          Type it again
        </label>
        <input
          id="confirm"
          name="confirm"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={72}
          placeholder="Repeat your password"
          aria-invalid={Boolean(state.fieldErrors?.confirm)}
          aria-describedby={state.fieldErrors?.confirm ? "confirm-error" : undefined}
          className="input"
        />
        {state.fieldErrors?.confirm && (
          <p id="confirm-error" className="error-text" role="alert">
            {state.fieldErrors.confirm}
          </p>
        )}
      </div>

      {state.error && (
        <p className="text-sm text-danger" role="alert">
          {state.error}
        </p>
      )}

      <button type="submit" className="btn-primary min-h-12 w-full" disabled={pending} aria-busy={pending}>
        {pending ? "Saving…" : "Save new password"}
      </button>
    </form>
  );
}
