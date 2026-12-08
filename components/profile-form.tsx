"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { updateProfileAction, type ActionState } from "@/lib/actions/listings";

const initialState: ActionState = {};

function Save() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-secondary shrink-0" disabled={pending}>
      {pending ? "Saving…" : "Save"}
    </button>
  );
}

export function ProfileNameForm({ currentName }: { currentName: string }) {
  const [state, formAction] = useActionState(updateProfileAction, initialState);

  return (
    <form action={formAction} className="mt-3 space-y-2">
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
          aria-invalid={Boolean(state.fieldErrors?.displayName)}
        />
        <Save />
      </div>
      {state.fieldErrors?.displayName && (
        <p className="error-text" role="alert">
          {state.fieldErrors.displayName}
        </p>
      )}
      {state.error && (
        <p className="error-text" role="alert">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="text-xs text-brand" role="status">
          {state.success}
        </p>
      )}
    </form>
  );
}
