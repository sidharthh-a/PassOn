"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { requestPasswordResetAction, type ResetRequestState } from "@/lib/actions/auth";

const initialState: ResetRequestState = {};

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary min-h-12 w-full" disabled={pending} aria-busy={pending}>
      {pending ? "Sending…" : "Send reset link"}
    </button>
  );
}

/** Asks Supabase to email a recovery link. */
export function ForgotPasswordForm() {
  const [state, action] = useActionState(requestPasswordResetAction, initialState);

  if (state.sentTo) {
    return (
      <div className="space-y-3 text-center">
        <p className="text-sm leading-relaxed text-ink">
          If <span className="font-medium">{state.sentTo}</span> has an account, the link is on its way. Open it on
          this device and set a new password.
        </p>
        <p className="text-xs leading-relaxed text-muted">
          The link works once and stops after an hour. Check the spam folder if it does not arrive.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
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
          placeholder="you@example.com"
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

      <Submit />
    </form>
  );
}
