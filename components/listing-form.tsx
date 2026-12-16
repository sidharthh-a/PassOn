"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/actions/listings";
import { CATEGORIES, type Category, type Listing } from "@/lib/types";
import { CATEGORY_META, toDateTimeLocalValue } from "@/lib/format";
import { POPULAR_ROUTES, placesFor, splitRoute, usesFromTo } from "@/lib/routes";
import { readListingForm, validateListingInput, type FieldErrors } from "@/lib/validation";
import { CategoryIcon } from "./category-icon";

const initialState: ActionState = {};

function SwapIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />
    </svg>
  );
}

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary min-h-12 w-full px-7 sm:w-auto" disabled={pending} aria-busy={pending}>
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
  const initialRoute = listing ? splitRoute(listing.route) : null;
  const [from, setFrom] = useState(initialRoute?.from ?? "");
  const [to, setTo] = useState(initialRoute?.to ?? "");
  const fromTo = usesFromTo(category);

  const errors = { ...state.fieldErrors, ...clientErrors };

  return (
    <form
      action={formAction}
      noValidate
      onSubmit={(event) => {
        const form = event.currentTarget;
        const result = validateListingInput(readListingForm(new FormData(form)));
        if (!result.ok) {
          event.preventDefault();
          setClientErrors(result.errors);
          const firstKey = Object.keys(result.errors)[0];
          const target =
            firstKey === "route" && usesFromTo(category)
              ? form.querySelector<HTMLElement>(`[name="${from.trim() ? "to" : "from"}"]`)
              : form.querySelector<HTMLElement>(`[name="${firstKey}"]`);
          target?.focus();
          return;
        }
        setClientErrors({});
      }}
      className="space-y-6"
    >
      {listing && <input type="hidden" name="id" value={listing.id} />}
      <input type="hidden" name="category" value={category} />

      {state.error && (
        <div role="alert" className="rounded-2xl border border-danger/30 bg-danger-soft p-3 text-sm text-danger">
          {state.error}
        </div>
      )}

      <fieldset>
        <legend className="label">Category</legend>
        <div className="grid grid-cols-2 gap-2">
          {CATEGORIES.map((item) => (
            <label
              key={item}
              className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm transition ${
                category === item ? "border-ink bg-solid text-solid-ink" : "border-line text-muted hover:text-ink"
              }`}
            >
              <CategoryIcon category={item} className="size-4" />
              <input
                type="radio"
                name="categoryChoice"
                value={item}
                checked={category === item}
                onChange={() => setCategory(item)}
                className="sr-only"
              />
              {CATEGORY_META[item].label}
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
          placeholder="Sleeper seat, Ernakulam to Chennai"
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? "title-error" : undefined}
          className="input"
        />
        <FieldError id="title-error" message={errors.title} />
      </div>

      {fromTo ? (
        <fieldset className="space-y-3">
          <legend className="label">Route</legend>
          <div className="flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <label htmlFor="from" className="label text-xs text-muted">
                From
              </label>
              <input
                id="from"
                name="from"
                type="text"
                required
                autoComplete="off"
                list="route-from-places"
                maxLength={80}
                value={from}
                onChange={(event) => setFrom(event.target.value)}
                placeholder={category === "train" ? "Ernakulam Jn" : "Ernakulam (Vyttila)"}
                aria-invalid={Boolean(errors.route)}
                aria-describedby={errors.route ? "route-error" : "route-hint"}
                className="input"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setFrom(to);
                setTo(from);
              }}
              aria-label="Swap From and To"
              title="Swap From and To"
              className="icon-btn mb-0.5 shrink-0"
            >
              <SwapIcon className="size-4" aria-hidden />
            </button>
            <div className="min-w-0 flex-1">
              <label htmlFor="to" className="label text-xs text-muted">
                To
              </label>
              <input
                id="to"
                name="to"
                type="text"
                required
                autoComplete="off"
                list="route-to-places"
                maxLength={80}
                value={to}
                onChange={(event) => setTo(event.target.value)}
                placeholder={category === "train" ? "Chennai Central" : "Koyambedu (CMBT)"}
                aria-invalid={Boolean(errors.route)}
                aria-describedby={errors.route ? "route-error" : "route-hint"}
                className="input"
              />
            </div>
          </div>
          <datalist id="route-from-places">
            {placesFor(category).map((place) => (
              <option key={place} value={place} />
            ))}
          </datalist>
          <datalist id="route-to-places">
            {placesFor(category).map((place) => (
              <option key={place} value={place} />
            ))}
          </datalist>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted">Popular:</span>
            {POPULAR_ROUTES[category].map((pair) => (
              <button
                key={`${pair.from}-${pair.to}`}
                type="button"
                onClick={() => {
                  setFrom(pair.from);
                  setTo(pair.to);
                }}
                className="chip min-h-10 px-3 text-xs"
              >
                {pair.from} → {pair.to}
              </button>
            ))}
          </div>

          <p id="route-hint" className="hint">
            Any city or station in India works — type it or pick a suggestion. Use the swap button to reverse
            the route.
          </p>
          <FieldError id="route-error" message={errors.route} />
        </fieldset>
      ) : (
        <div>
          <label htmlFor="route" className="label">
            Venue
          </label>
          <input
            id="route"
            name="route"
            type="text"
            required
            maxLength={160}
            defaultValue={listing?.route ?? ""}
            placeholder={category === "movie" ? "PVR Grand Galada, Chennai" : "VIT Chennai campus, Vandalur Road"}
            aria-invalid={Boolean(errors.route)}
            aria-describedby={errors.route ? "route-error" : "route-hint"}
            className="input"
          />
          <p id="route-hint" className="hint">
            Be specific — students filter by the places they actually go to.
          </p>
          <FieldError id="route-error" message={errors.route} />
        </div>
      )}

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
          Asking price
        </label>
        <div className="relative">
          <span
            className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2 text-base text-muted"
            aria-hidden
          >
            ₹
          </span>
          <input
            id="price"
            name="price"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            required
            maxLength={7}
            defaultValue={listing ? String(listing.price) : ""}
            placeholder="500"
            aria-invalid={Boolean(errors.price)}
            aria-describedby={errors.price ? "price-error" : "price-hint"}
            className="input pl-9"
          />
        </div>
        <p id="price-hint" className="hint">
          Enter 0 if you are passing it on for free.
        </p>
        <FieldError id="price-error" message={errors.price} />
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
          placeholder="Seat number, coach, boarding point or anything the buyer should know"
          aria-invalid={Boolean(errors.note)}
          aria-describedby={errors.note ? "note-error" : "note-hint"}
          className="input input-area"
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
        <div className="flex items-center gap-2">
          <span
            className="grid h-12 shrink-0 place-items-center rounded-full border border-line bg-surface px-4 text-sm text-muted"
            aria-hidden
          >
            +91
          </span>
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
        </div>
        <p id="whatsapp-hint" className="hint">
          Hidden from the public. Only signed-in buyers who tap “Contact seller” receive a WhatsApp link.
        </p>
        <FieldError id="whatsapp-error" message={errors.whatsapp} />
      </div>

      <div className="border-t border-line pt-5">
        <p className="text-xs leading-relaxed text-muted">
          By posting you agree to the{" "}
          <Link href="/terms" className="link">
            terms
          </Link>{" "}
          and confirm you are passing on your own ticket.
        </p>
      </div>
      {/* The sticky button and the spacer below it are direct children of the form so the
          sticky wrapper has room to lift above the fixed mobile nav (a short parent clamps it). */}
      <div className="sticky bottom-24 z-10 md:static">
        <SubmitButton label={submitLabel} />
      </div>
      <div aria-hidden className="h-24 md:hidden" />
    </form>
  );
}
