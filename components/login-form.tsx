"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { passwordAuthAction, signInWithGoogleAction, type PasswordAuthState } from "@/lib/actions/auth";
import { ArrowRightIcon, GoogleIcon } from "./icons";

const initialState: PasswordAuthState = {};
type Mode = "signin" | "signup";

function PasswordSubmit({ mode }: { mode: Mode }) {
  const { pending } = useFormStatus();
  const label = mode === "signup" ? "Create my account" : "Sign in";
  const pendingLabel = mode === "signup" ? "Creating…" : "Signing in…";
  return (
    <button type="submit" className="btn-primary w-full" disabled={pending} aria-busy={pending}>
      {pending ? pendingLabel : label}
      {!pending && <ArrowRightIcon className="size-4" aria-hidden />}
    </button>
  );
}

function GoogleSubmit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-secondary w-full" disabled={pending} aria-busy={pending}>
      {pending ? (
        "Opening Google…"
      ) : (
        <>
          <GoogleIcon className="size-5" />
          Continue with Google
        </>
      )}
    </button>
  );
}

/** Email + password, with Google as the second option. */
export function LoginForm({ next, error }: { next: string; error?: string }) {
  const [mode, setMode] = useState<Mode>("signin");
  const [state, action] = useActionState(passwordAuthAction, initialState);

  const tabClass = (value: Mode) =>
    `flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${
      mode === value ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"
    }`;

  return (
    <div className="space-y-5">
      <div role="tablist" aria-label="Sign in or create an account" className="flex gap-1 rounded-xl bg-surface-2 p-1">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signin"}
          className={tabClass("signin")}
          onClick={() => setMode("signin")}
        >
          Sign in
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signup"}
          className={tabClass("signup")}
          onClick={() => setMode("signup")}
        >
          Create account
        </button>
      </div>

      <form action={action} className="space-y-4" key={mode}>
        <input type="hidden" name="mode" value={mode} />
        <input type="hidden" name="next" value={next} />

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

        <div>
          <label htmlFor="password" className="label">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            required
            minLength={8}
            maxLength={72}
            placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
            aria-invalid={Boolean(state.fieldErrors?.password)}
            aria-describedby={state.fieldErrors?.password ? "password-error" : mode === "signup" ? "password-hint" : undefined}
            className="input"
          />
          {mode === "signup" && !state.fieldErrors?.password && (
            <p id="password-hint" className="hint">
              We store your password scrambled. We never see it.
            </p>
          )}
          {state.fieldErrors?.password && (
            <p id="password-error" className="error-text" role="alert">
              {state.fieldErrors.password}
            </p>
          )}
        </div>

        {state.error && (
          <p className="text-sm text-danger" role="alert">
            {state.error}
          </p>
        )}

        <PasswordSubmit mode={mode} />
      </form>

      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-line" />
        <span className="text-xs text-muted">or</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <form action={signInWithGoogleAction}>
        <input type="hidden" name="next" value={next} />
        <GoogleSubmit />
      </form>

      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
