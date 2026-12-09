"use client";

import { useFormStatus } from "react-dom";
import { signInWithGoogleAction } from "@/lib/actions/auth";
import { GoogleIcon } from "./icons";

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

/** Single step: hand the visitor to Google, then back to the callback route. */
export function LoginForm({ next, error }: { next: string; error?: string }) {
  return (
    <div className="space-y-4">
      <form action={signInWithGoogleAction}>
        <input type="hidden" name="next" value={next} />
        <GoogleSubmit />
      </form>

      <p className="text-center text-xs leading-relaxed text-muted">
        New here? The same button creates your account. We only store your name and email address.
      </p>

      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
