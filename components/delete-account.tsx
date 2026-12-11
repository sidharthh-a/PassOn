"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { deleteAccountAction, type AccountState } from "@/lib/actions/account";
import { TrashIcon } from "./icons";

const initialState: AccountState = {};

function DeleteButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className="btn-danger min-h-10"
      disabled={pending}
      aria-busy={pending}
    >
      <TrashIcon className="size-4" aria-hidden />
      {pending ? "Deleting…" : "Delete my account"}
    </button>
  );
}

/** Collapsed by default: this is destructive and should never be one stray tap. */
export function DeleteAccount() {
  const [state, formAction] = useActionState(deleteAccountAction, initialState);

  return (
    <details className="rounded-3xl border border-line p-5">
      <summary className="cursor-pointer text-sm font-medium">Delete my account and data</summary>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        This removes your login, your profile, every pass you posted and every report you sent. It cannot be
        undone.
      </p>
      <form action={formAction} className="mt-3 space-y-3">
        <label className="flex items-start gap-2 text-sm text-muted">
          <input type="checkbox" name="confirm" value="delete" required className="mt-0.5 size-4" />
          <span>Yes, delete everything linked to my account.</span>
        </label>
        <DeleteButton />
        {state.error && (
          <p className="error-text" role="alert">
            {state.error}
          </p>
        )}
      </form>
    </details>
  );
}
