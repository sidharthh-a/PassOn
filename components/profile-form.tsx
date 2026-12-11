"use client";

import { useActionState, useOptimistic, useRef } from "react";
import { useFormStatus } from "react-dom";
import { updateProfileAction, type ActionState } from "@/lib/actions/listings";
import { CheckCircleIcon } from "./icons";

const initialState: ActionState = {};

function Save() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-secondary shrink-0" disabled={pending} aria-busy={pending}>
      {pending ? "Saving…" : "Save"}
    </button>
  );
}

function Retry({ onClick }: { onClick: () => void }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      className="text-xs font-medium text-danger underline decoration-danger/40 underline-offset-4"
    >
      {pending ? "Retrying…" : "Try again"}
    </button>
  );
}

export function ProfileNameForm({ currentName }: { currentName: string }) {
  const [state, formAction] = useActionState(updateProfileAction, initialState);
  const [optimisticName, showOptimisticName] = useOptimistic(
    currentName,
    (_previous, next: string) => next,
  );
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      action={(formData) => {
        // Show the new name at once; React drops it and falls back to the saved
        // value if the action reports an error.
        showOptimisticName(String(formData.get("displayName") ?? "").trim() || currentName);
        formAction(formData);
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
        <Save />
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
            <Retry onClick={() => formRef.current?.requestSubmit()} />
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
