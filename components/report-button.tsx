"use client";

import { useActionState, useState } from "react";
import { reportListingAction, type ReportState } from "@/lib/actions/reports";
import { REPORT_REASONS } from "@/lib/types";
import { FlagIcon } from "./icons";

const initialState: ReportState = {};

/** Collapsed by default so it never competes with the contact button. */
export function ReportButton({ listingId, signedIn }: { listingId: string; signedIn: boolean }) {
  const [state, formAction] = useActionState(reportListingAction, initialState);
  const [open, setOpen] = useState(false);

  if (!signedIn) {
    return (
      <p className="text-center text-xs text-muted">
        <a href={`/login?next=/listings/${listingId}`} className="link">
          Sign in
        </a>{" "}
        to report this listing.
      </p>
    );
  }

  return (
    <div className="text-center">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="report-form"
        className="btn-ghost mx-auto text-xs text-muted"
      >
        <FlagIcon className="size-4" aria-hidden />
        Report this listing
      </button>

      {open && (
        <div id="report-form" className="card mt-2 space-y-3 p-4 text-left">
          {state.success ? (
            <p className="text-sm text-brand" role="status">
              {state.success}
            </p>
          ) : (
            <form action={formAction} className="space-y-3">
              <input type="hidden" name="listingId" value={listingId} />
              <div>
                <label htmlFor="report-reason" className="label text-sm">
                  What is wrong?
                </label>
                <select id="report-reason" name="reason" required className="input">
                  <option value="">Choose a reason</option>
                  {REPORT_REASONS.map((reason) => (
                    <option key={reason} value={reason}>
                      {reason}
                    </option>
                  ))}
                </select>
                {state.fieldErrors?.reason && (
                  <p className="error-text" role="alert">
                    {state.fieldErrors.reason}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="report-details" className="label text-sm">
                  Details <span className="font-normal text-muted">(optional)</span>
                </label>
                <textarea id="report-details" name="details" rows={2} maxLength={500} className="input" />
                {state.fieldErrors?.details && (
                  <p className="error-text" role="alert">
                    {state.fieldErrors.details}
                  </p>
                )}
              </div>
              {state.error && (
                <p className="text-sm text-danger" role="alert">
                  {state.error}
                </p>
              )}
              <button type="submit" className="btn-secondary w-full text-sm">
                Send report
              </button>
              <p className="text-[11px] text-muted">
                Reports go to the moderators. We never tell the seller who reported them.
              </p>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
