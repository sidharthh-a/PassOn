"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useFormStatus } from "react-dom";
import { signInWithGoogleAction } from "@/lib/actions/auth";
import type { PasswordAuthState } from "@/lib/auth/password";
import { GoogleIcon } from "./icons";

const initialState: PasswordAuthState = {};
type Mode = "signin" | "signup";

function PasswordSubmit({ mode, pending }: { mode: Mode; pending: boolean }) {
  const label = mode === "signup" ? "Create my account" : "Sign in";
  const pendingLabel = mode === "signup" ? "Creating…" : "Signing in…";
  return (
    <button type="submit" className="btn-primary min-h-12 w-full" disabled={pending} aria-busy={pending}>
      {pending ? pendingLabel : label}
    </button>
  );
}

/**
 * Email + password, with Google as the second option. The password pair posts
 * to a route handler so a blocked attempt returns 429 with Retry-After on the
 * reply itself; the message stays inline.
 */
export function LoginForm({ next, error }: { next: string; error?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [state, setState] = useState<PasswordAuthState>(initialState);
  const [pending, setPending] = useState(false);

  const tabClass = (value: Mode) =>
    `flex-1 rounded-full px-3 py-2 text-sm transition ${
      mode === value ? "bg-solid font-medium text-solid-ink" : "text-muted hover:text-ink"
    }`;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = new FormData(form);
    setPending(true);
    setState(initialState);
    try {
      const response = await fetch("/api/auth/password", {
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
    <div className="space-y-5">
      <div role="tablist" aria-label="Sign in or create an account" className="flex gap-1 rounded-full border border-line p-1">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signin"}
          className={tabClass("signin")}
          onClick={() => {
            setMode("signin");
            setState(initialState);
          }}
        >
          Sign in
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "signup"}
          className={tabClass("signup")}
          onClick={() => {
            setMode("signup");
            setState(initialState);
          }}
        >
          Create account
        </button>
      </div>

      <form onSubmit={submit} className="space-y-4" key={mode}>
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

        <div>
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <label htmlFor="password" className="label mb-0">
              Password
            </label>
            {mode === "signin" && (
              <Link href="/forgot-password" className="link text-xs">
                Forgot password?
              </Link>
            )}
          </div>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            required
            minLength={8}
            maxLength={72}
            placeholder={mode === "signup" ? "At least 8 characters" : "Enter your password"}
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

        <PasswordSubmit mode={mode} pending={pending} />
      </form>

      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-line" />
        <span className="text-[11px] uppercase tracking-[0.14em] text-muted">or</span>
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

function GoogleSubmit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-secondary min-h-12 w-full" disabled={pending} aria-busy={pending}>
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
