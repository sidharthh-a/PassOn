"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import { updateProfileAction, type ActionState } from "@/lib/actions/listings";
import { CheckCircleIcon } from "./icons";

const initialState: ActionState = {};

export function ProfileNameForm({ currentName }: { currentName: string }) {
  const [state, setState] = useState<ActionState>(initialState);
  const [pending, startTransition] = useTransition();
  const [optimisticName, showOptimisticName] = useOptimistic(
    currentName,
    (_previous, next: string) => next,
  );
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      action={(formData) => {
        // Show the new name at once; React drops it if the action fails.
        showOptimisticName(String(formData.get("displayName") ?? "").trim() || currentName);
        startTransition(async () => {
          try {
            setState(await updateProfileAction({}, formData));
          } catch {
            // Offline or the server never answered. Keep the old name and offer
            // a retry instead of sending the whole page to the error boundary.
            setState({ error: "You appear to be offline." });
          }
        });
      }}
      className="mt-3 space-y-2"
    >
      <label htmlFor="displayName" className="sr-only">
        Display name
      </label>
      <div className="flex gap-2">
        <input
          id="displayName"
          name="displayName"
          type="text"
          required
          minLength={2}
          maxLength={40}
          defaultValue={currentName}
          placeholder="How buyers see you"
          className="input"
          aria-invalid={Boolean(state.fieldErrors?.displayName || state.error)}
          aria-describedby="displayName-status"
        />
        <button type="submit" className="btn-secondary shrink-0" disabled={pending} aria-busy={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
      </div>

      <div id="displayName-status" aria-live="polite" className="min-h-5 text-xs">
        {state.success ? (
          <span className="saved-pop inline-flex items-center gap-1.5 font-medium text-brand">
            <CheckCircleIcon className="size-4" aria-hidden />
            Name saved ✓ — buyers now see “{optimisticName}”.
          </span>
        ) : state.fieldErrors?.displayName ? (
          <span className="text-danger" role="alert">
            {state.fieldErrors.displayName}
          </span>
        ) : state.error ? (
          <span className="inline-flex flex-wrap items-center gap-2" role="alert">
            <span className="text-danger">{state.error} Your old name is still showing.</span>
            <button
              type="button"
              onClick={() => formRef.current?.requestSubmit()}
              disabled={pending}
              className="text-xs font-medium text-danger underline decoration-danger/40 underline-offset-4"
            >
              {pending ? "Retrying…" : "Try again"}
            </button>
          </span>
        ) : optimisticName !== currentName ? (
          <span className="text-muted">Saving as “{optimisticName}”…</span>
        ) : (
          <span className="text-muted">Buyers see “{currentName || "no name yet"}”.</span>
        )}
      </div>
    </form>
  );
}
