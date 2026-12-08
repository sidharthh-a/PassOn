"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { requestOtpAction, verifyOtpAction, type AuthState } from "@/lib/actions/auth";
import { ArrowRightIcon } from "./icons";

const initialState: AuthState = {};

function Submit({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary w-full" disabled={pending} aria-busy={pending}>
      {pending ? pendingLabel : label}
      {!pending && <ArrowRightIcon className="size-4" aria-hidden />}
    </button>
  );
}

/** Two step email OTP: request a code, then enter the 6 digits. */
export function LoginForm({ next, linkError }: { next: string; linkError?: string }) {
  const [requestState, requestAction] = useActionState(requestOtpAction, initialState);
  const [verifyState, verifyAction] = useActionState(verifyOtpAction, initialState);
  // "Use a different email" hides the code step until the next send completes.
  const [dismissed, setDismissed] = useState<AuthState | null>(null);

  const email = requestState.sentTo ?? "";
  const showingCode = Boolean(email) && dismissed !== requestState;

  if (showingCode) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-brand/25 bg-brand-soft/60 p-3 text-sm">
          <p className="font-medium text-ink">Code sent to {email}</p>
          <p className="mt-0.5 text-xs text-muted">
            Check your spam folder if it does not arrive within a minute. Tap the link in the email, or type
            the code above. The code and link work once and expire in an hour.
          </p>
        </div>

        <form action={verifyAction} className="space-y-4">
          <input type="hidden" name="email" value={email} />
          <input type="hidden" name="next" value={next} />
          <div>
            <label htmlFor="token" className="label">
              6-digit code
            </label>
            <input
              id="token"
              name="token"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              autoFocus
              placeholder="123456"
              aria-invalid={Boolean(verifyState.fieldErrors?.token || verifyState.error)}
              aria-describedby={verifyState.fieldErrors?.token ? "token-error" : undefined}
              className="input text-center text-2xl font-semibold tracking-[0.4em]"
            />
            {verifyState.fieldErrors?.token && (
              <p id="token-error" className="error-text" role="alert">
                {verifyState.fieldErrors.token}
              </p>
            )}
          </div>
          {verifyState.error && (
            <p className="text-sm text-danger" role="alert">
              {verifyState.error}
            </p>
          )}
          <Submit label="Verify and continue" pendingLabel="Verifying…" />
        </form>

        <button
          type="button"
          className="btn-ghost mx-auto text-xs"
          onClick={() => setDismissed(requestState)}
        >
          Use a different email or resend
        </button>
      </div>
    );
  }

  return (
    <form
      action={requestAction}
      className="space-y-4"
      onSubmit={(event) => {
        const input = event.currentTarget.querySelector<HTMLInputElement>('input[name="email"]');
        const value = input?.value ?? "";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())) {
          event.preventDefault();
          input?.focus();
        }
      }}
    >
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="email" className="label">
          College or personal email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          aria-invalid={Boolean(requestState.fieldErrors?.email || requestState.error)}
          aria-describedby={requestState.fieldErrors?.email ? "email-error" : "email-hint"}
          className="input"
        />
        <p id="email-hint" className="hint">
          We email you a 6-digit code. No password to remember.
        </p>
        {requestState.fieldErrors?.email && (
          <p id="email-error" className="error-text" role="alert">
            {requestState.fieldErrors.email}
          </p>
        )}
      </div>
      {requestState.error && (
        <p className="text-sm text-danger" role="alert">
          {requestState.error}
        </p>
      )}
      {linkError && (
        <p className="text-sm text-danger" role="alert">
          {linkError}
        </p>
      )}
      <Submit label="Email me a code" pendingLabel="Sending…" />
    </form>
  );
}
