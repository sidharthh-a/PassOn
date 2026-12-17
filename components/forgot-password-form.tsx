"use client";

import { useState, type FormEvent } from "react";
import type { ResetRequestState } from "@/lib/auth/password";
import { SubmitButton } from "./submit-button";

const initialState: ResetRequestState = {};

/** Asks Supabase to email a recovery link. */
export function ForgotPasswordForm() {
  const [state, setState] = useState<ResetRequestState>(initialState);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = new FormData(event.currentTarget);
    setPending(true);
    setState(initialState);
    try {
      const response = await fetch("/api/auth/reset", {
        method: "POST",
        body,
        headers: { Accept: "application/json" },
      });
      setState((await response.json()) as ResetRequestState);
    } catch {
      setState({ error: "We could not reach the site. Check your connection and try again." });
    } finally {
      setPending(false);
    }
  }

  if (state.sent) {
    return (
      <div className="space-y-3 text-center" role="status" aria-live="polite">
        <p className="text-sm leading-relaxed text-ink">
          If that email has an account, we’ve sent a link to set a new password.
        </p>
        <p className="text-xs leading-relaxed text-muted">
          Open it on this device and choose your new password. The link works once and stops after an hour. Check the
          spam folder if it does not arrive.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="email" className="label">
          Email address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="name@email.com"
          aria-invalid={Boolean(state.fieldErrors?.email)}
          aria-describedby={state.fieldErrors?.email ? "email-error" : undefined}
          className="input"
        />
        {state.fieldErrors?.email && (
          <p id="email-error" className="error-text" role="alert">
            {state.fieldErrors.email}
          </p>
        )}
      </div>

      {state.error && (
        <p className="text-sm text-danger" role="alert">
          {state.error}
        </p>
      )}

      <SubmitButton idle="Send reset link" pendingLabel="Sending…" pending={pending} fullWidth />
    </form>
  );
}
