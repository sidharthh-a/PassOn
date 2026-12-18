"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { updateProfileAction, type ActionState } from "@/lib/actions/listings";
import { CheckCircleIcon } from "./icons";
import { SubmitButton } from "./submit-button";

const initialState: ActionState = {};

const PULSE_MS = 700;
const SAVED_MS = 1500;

export function ProfileNameForm({
  currentName,
  action = updateProfileAction,
}: {
  currentName: string;
  /** Defaults to the real server action; injectable for tests. */
  action?: (state: ActionState, formData: FormData) => Promise<ActionState>;
}) {
  const [state, setState] = useState<ActionState>(initialState);
  // Controlled so the typed value survives a failed save (React resets
  // uncontrolled fields after a form action).
  const [name, setName] = useState(currentName);
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [optimisticName, showOptimisticName] = useOptimistic(
    currentName,
    (_previous, next: string) => next,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pulseTimer = useRef<number | undefined>(undefined);
  const savedTimer = useRef<number | undefined>(undefined);
  const errorTimer = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      window.clearTimeout(pulseTimer.current);
      window.clearTimeout(savedTimer.current);
      window.clearTimeout(errorTimer.current);
    },
    [],
  );

  function restartClass(name: "save-pulse" | "save-error") {
    const el = inputRef.current;
    if (!el) return;
    el.classList.remove("save-pulse", "save-error");
    void el.offsetWidth; // restart the keyframes on repeat saves
    el.classList.add(name);
  }

  function showSaved() {
    setSaved(true);
    restartClass("save-pulse");
    window.clearTimeout(pulseTimer.current);
    window.clearTimeout(savedTimer.current);
    pulseTimer.current = window.setTimeout(() => inputRef.current?.classList.remove("save-pulse"), PULSE_MS);
    savedTimer.current = window.setTimeout(() => setSaved(false), SAVED_MS);
  }

  function showError() {
    setSaved(false);
    restartClass("save-error");
    window.clearTimeout(errorTimer.current);
    errorTimer.current = window.setTimeout(() => inputRef.current?.classList.remove("save-error"), 900);
  }

  return (
    <form
      ref={formRef}
      action={(formData) => {
        // Show the new name at once; React drops it if the action fails.
        showOptimisticName(String(formData.get("displayName") ?? "").trim() || currentName);
        setState(initialState);
        setSaved(false);
        startTransition(async () => {
          try {
            const result = await action({}, formData);
            setState(result);
            if (result.success) showSaved();
            else showError();
          } catch {
            // Offline or the server never answered. Keep the typed value and
            // offer a retry instead of sending the page to the error boundary.
            setState({ error: "You appear to be offline." });
            showError();
          }
        });
      }}
      className="mt-3 space-y-2"
    >
      <label htmlFor="displayName" className="label">
        Display name
      </label>
      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          id="displayName"
          name="displayName"
          type="text"
          required
          minLength={2}
          maxLength={40}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="The name buyers see"
          className="input min-w-0 flex-1"
          aria-invalid={Boolean(state.fieldErrors?.displayName || state.error)}
          aria-describedby="displayName-status"
        />
        <SubmitButton
          idle="Save"
          pendingLabel="Saving…"
          successLabel="Saved ✓"
          pending={pending}
          success={saved}
          variant="secondary"
          className="min-w-24 px-4"
        />
      </div>

      {/* Small fixed min-height: status and error text never push the content below. */}
      <div
        id="displayName-status"
        role="status"
        aria-live="polite"
        className="min-h-6 text-xs leading-relaxed"
      >
        {saved ? (
          <span className="inline-flex items-center gap-1.5 font-medium text-success">
            <CheckCircleIcon className="size-4 shrink-0" aria-hidden />
            Name saved — buyers now see “{optimisticName}”.
          </span>
        ) : state.fieldErrors?.displayName ? (
          <span className="text-danger" role="alert">
            {state.fieldErrors.displayName}
          </span>
        ) : state.error ? (
          <span className="inline-flex flex-wrap items-center gap-2" role="alert">
            <span className="text-danger">{state.error}</span>
            <button
              type="button"
              onClick={() => formRef.current?.requestSubmit()}
              disabled={pending}
              className="text-xs font-medium text-danger underline decoration-danger/40 underline-offset-4"
            >
              {pending ? "Retrying…" : "Try again"}
            </button>
          </span>
        ) : pending ? (
          <span className="text-muted">Saving as “{optimisticName}”…</span>
        ) : (
          <span className="text-muted">Buyers see “{currentName || "no name yet"}”.</span>
        )}
      </div>
    </form>
  );
}
