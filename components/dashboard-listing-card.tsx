"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { deleteListingAction, markListingSoldAction } from "@/lib/actions/listings";
import { CATEGORY_META, formatEventDate, formatPrice } from "@/lib/format";
import type { MyListing } from "@/lib/types";
import { CategoryIcon } from "./category-icon";
import { CircleIcon, PencilIcon, TrashIcon } from "./icons";

const ACTION_BUTTON =
  "flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full border px-2 text-xs font-medium transition active:scale-[0.98] disabled:opacity-60";

/**
 * One live listing on the dashboard. Mark sold and Delete update the card
 * straight away (pending label / instant removal) and roll back with an inline
 * error if the server refuses. Delete asks for confirmation inside the card,
 * not in a browser dialog.
 */
export function DashboardListingCard({ listing }: { listing: MyListing }) {
  const [confirming, setConfirming] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [pending, setPending] = useState<"sold" | "delete" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  // Synchronous guard: two taps in the same frame both see pending === null,
  // so a ref stops the second request before the disabled state renders.
  const busyRef = useRef(false);

  if (hidden) return null;

  function markSold() {
    if (busyRef.current) return;
    busyRef.current = true;
    setError(null);
    setPending("sold");
    // Move the card out of the live list at once; the server render puts it in
    // "Sold or expired". If the server refuses, the card comes back with an error.
    setHidden(true);
    const formData = new FormData();
    formData.set("id", listing.id);
    startTransition(async () => {
      try {
        const result = await markListingSoldAction(formData);
        if (result.error) {
          busyRef.current = false;
          setHidden(false);
          setPending(null);
          setError(result.error);
        }
      } catch {
        busyRef.current = false;
        setHidden(false);
        setPending(null);
        setError("We could not reach the site. Check your connection and try again.");
      }
    });
  }

  function confirmDelete() {
    if (busyRef.current) return;
    busyRef.current = true;
    setError(null);
    setPending("delete");
    setConfirming(false);
    setHidden(true);
    const formData = new FormData();
    formData.set("id", listing.id);
    startTransition(async () => {
      try {
        const result = await deleteListingAction(formData);
        if (result.error) {
          busyRef.current = false;
          setHidden(false);
          setPending(null);
          setError(result.error);
        }
      } catch {
        busyRef.current = false;
        setHidden(false);
        setPending(null);
        setError("We could not reach the site. Check your connection and try again.");
      }
    });
  }

  return (
    <li className="space-y-3 p-4">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full border border-line text-muted">
          <CategoryIcon category={listing.category} className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <span className="text-[10px] uppercase tracking-[0.14em] text-muted">
            {CATEGORY_META[listing.category].label}
          </span>
          <Link
            href={`/listings/${listing.id}`}
            className="mt-1 block truncate text-sm font-medium hover:opacity-70"
          >
            {listing.title}
          </Link>
          <p className="truncate text-xs text-muted">{listing.route}</p>
          <p className="mt-1 text-xs text-muted">
            {formatEventDate(listing.event_at)} · {formatPrice(listing.price)}
          </p>
        </div>
      </div>

      {error && (
        <p className="error-text" role="alert">
          {error}
        </p>
      )}

      {confirming ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-danger/30 bg-danger-soft px-3 py-1.5">
          <p className="text-xs font-medium text-danger" role="alert">
            Delete this pass?
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="min-h-11 rounded-full border border-line bg-card px-4 text-xs font-medium transition active:scale-[0.98]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              aria-label={`Confirm delete ${listing.title}`}
              className="min-h-11 rounded-full bg-danger px-4 text-xs font-medium text-white transition active:scale-[0.98]"
            >
              Delete
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={markSold}
            disabled={pending !== null}
            aria-busy={pending === "sold" || undefined}
            aria-label={`Mark ${listing.title} as sold`}
            className={`${ACTION_BUTTON} border-line text-muted hover:text-ink`}
          >
            {pending === "sold" ? (
              <span
                aria-hidden
                className="size-3.5 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
              />
            ) : (
              <CircleIcon className="size-4 shrink-0" aria-hidden />
            )}
            <span className="truncate">{pending === "sold" ? "Marking…" : "Mark sold"}</span>
          </button>
          <Link
            href={`/dashboard/listings/${listing.id}/edit`}
            prefetch
            aria-label={`Edit ${listing.title}`}
            className={`${ACTION_BUTTON} border-line text-muted hover:text-ink`}
          >
            <PencilIcon className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">Edit</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setConfirming(true);
            }}
            disabled={pending !== null}
            aria-label={`Delete ${listing.title}`}
            className={`${ACTION_BUTTON} border-danger/30 text-danger hover:bg-danger-soft`}
          >
            <TrashIcon className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">Delete</span>
          </button>
        </div>
      )}
    </li>
  );
}
