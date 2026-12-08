"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/actions/listings";
import { CATEGORIES, type Category, type Listing } from "@/lib/types";
import { CATEGORY_META, toDateTimeLocalValue } from "@/lib/format";
import { validateListingInput, type FieldErrors } from "@/lib/validation";

const initialState: ActionState = {};

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary w-full sm:w-auto" disabled={pending} aria-busy={pending}>
      {pending ? "Saving…" : label}
    </button>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="error-text" role="alert">
      {message}
    </p>
  );
}

export function ListingForm({
  action,
  listing,
  submitLabel,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  listing?: Listing & { whatsapp?: string };
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, initialState);
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const [category, setCategory] = useState<Category>(listing?.category ?? "train");

  const errors = { ...state.fieldErrors, ...clientErrors };

  return (
    <form
      action={formAction}
      noValidate
      onSubmit={(event) => {
        const form = event.currentTarget;
        const formData = new FormData(form);
        const result = validateListingInput({
          title: String(formData.get("title") ?? ""),
          category: String(formData.get("category") ?? ""),
          route: String(formData.get("route") ?? ""),
          eventAt: String(formData.get("eventAt") ?? ""),
          price: String(formData.get("price") ?? ""),
          note: String(formData.get("note") ?? ""),
          whatsapp: String(formData.get("whatsapp") ?? ""),
        });
        if (!result.ok) {
          event.preventDefault();
          setClientErrors(result.errors);
          const firstKey = Object.keys(result.errors)[0];
          form.querySelector<HTMLElement>(`[name="${firstKey}"]`)?.focus();
          return;
        }
        setClientErrors({});
      }}
      className="space-y-6"
    >
      {listing && <input type="hidden" name="id" value={listing.id} />}
      <input type="hidden" name="category" value={category} />

      {state.error && (
        <div role="alert" className="rounded-xl border border-danger/30 bg-danger-soft p-3 text-sm text-danger">
          {state.error}
        </div>
      )}

      <fieldset>
        <legend className="label">Category</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {CATEGORIES.map((item) => (
            <label
              key={item}
              className={`flex min-h-16 cursor-pointer flex-col items-start justify-center gap-0.5 rounded-xl border px-3 py-2 text-sm transition ${
                category === item
                  ? "border-brand bg-brand-soft text-brand"
                  : "border-line bg-surface text-muted hover:border-brand/40"
              }`}
            >
              <span className="text-lg leading-none" aria-hidden>
                {CATEGORY_META[item].emoji}
              </span>
              <span className="flex items-center gap-2 font-semibold">
                <input
                  type="radio"
                  name="categoryChoice"
                  value={item}
                  checked={category === item}
                  onChange={() => setCategory(item)}
                  className="sr-only"
                />
                {CATEGORY_META[item].label}
              </span>
            </label>
          ))}
        </div>
        <FieldError id="category-error" message={errors.category} />
      </fieldset>

      <div>
        <label htmlFor="title" className="label">
          Title
        </label>
        <input
          id="title"
          name="title"
          type="text"
          required
          maxLength={120}
          defaultValue={listing?.title ?? ""}
          placeholder="Two sleeper seats, KTR to Egmore"
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? "title-error" : undefined}
          className="input"
        />
        <FieldError id="title-error" message={errors.title} />
      </div>

      <div>
        <label htmlFor="route" className="label">
          Route or venue
        </label>
        <input
          id="route"
          name="route"
          type="text"
          required
          maxLength={160}
          defaultValue={listing?.route ?? ""}
          placeholder={category === "movie" ? "PVR Grand Galada, Chennai" : "Kattankulathur (KTR) → Egmore"}
          aria-invalid={Boolean(errors.route)}
          aria-describedby={errors.route ? "route-error" : "route-hint"}
          className="input"
        />
        <p id="route-hint" className="hint">
          Be specific — students filter by the places they actually travel.
        </p>
        <FieldError id="route-error" message={errors.route} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="eventAt" className="label">
            Date and time
          </label>
          <input
            id="eventAt"
            name="eventAt"
            type="datetime-local"
            required
            defaultValue={listing ? toDateTimeLocalValue(listing.event_at) : ""}
            aria-invalid={Boolean(errors.eventAt)}
            aria-describedby={errors.eventAt ? "eventAt-error" : "eventAt-hint"}
            className="input"
          />
          <p id="eventAt-hint" className="hint">
            The listing hides itself automatically after this time.
          </p>
          <FieldError id="eventAt-error" message={errors.eventAt} />
        </div>

        <div>
          <label htmlFor="price" className="label">
            Asking price (₹)
          </label>
          <input
            id="price"
            name="price"
            type="text"
            inputMode="numeric"
            required
            maxLength={7}
            defaultValue={listing ? String(listing.price) : ""}
            placeholder="350"
            aria-invalid={Boolean(errors.price)}
            aria-describedby={errors.price ? "price-error" : "price-hint"}
            className="input"
          />
          <p id="price-hint" className="hint">
            Enter 0 if you are passing it on for free.
          </p>
          <FieldError id="price-error" message={errors.price} />
        </div>
      </div>

      <div>
        <label htmlFor="note" className="label">
          Note <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea
          id="note"
          name="note"
          rows={3}
          maxLength={500}
          defaultValue={listing?.note ?? ""}
          placeholder="Seat numbers, PNR status, why you are passing it on…"
          aria-invalid={Boolean(errors.note)}
          aria-describedby={errors.note ? "note-error" : "note-hint"}
          className="input resize-y"
        />
        <p id="note-hint" className="hint">
          Do not paste full ticket images, PNRs or ID details. Share those only with the buyer you choose.
        </p>
        <FieldError id="note-error" message={errors.note} />
      </div>

      <div>
        <label htmlFor="whatsapp" className="label">
          Your WhatsApp number
        </label>
        <input
          id="whatsapp"
          name="whatsapp"
          type="tel"
          inputMode="tel"
          required
          maxLength={16}
          defaultValue={listing?.whatsapp ?? ""}
          placeholder="98765 43210"
          autoComplete="tel-national"
          aria-invalid={Boolean(errors.whatsapp)}
          aria-describedby={errors.whatsapp ? "whatsapp-error" : "whatsapp-hint"}
          className="input"
        />
        <p id="whatsapp-hint" className="hint">
          Hidden from the public. Only signed-in buyers who tap “Contact seller” receive a WhatsApp link.
        </p>
        <FieldError id="whatsapp-error" message={errors.whatsapp} />
      </div>

      <div className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted">
          By posting you agree to the{" "}
          <a href="/terms" className="link">
            terms
          </a>{" "}
          and confirm you are passing on your own ticket.
        </p>
        <SubmitButton label={submitLabel} />
      </div>
    </form>
  );
}
