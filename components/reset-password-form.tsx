"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { updatePasswordAction, type PasswordAuthState } from "@/lib/actions/auth";

const initialState: PasswordAuthState = {};

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary min-h-12 w-full" disabled={pending} aria-busy={pending}>
      {pending ? "Saving…" : "Save new password"}
    </button>
  );
}

/** Sets a password for the account in the recovery session. */
export function ResetPasswordForm() {
  const [state, action] = useActionState(updatePasswordAction, initialState);

  return (
    <form action={action} className="space-y-4">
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
          placeholder="Same password"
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

      <Submit />
    </form>
  );
}
