"use client";

import { useSearchParams } from "next/navigation";

/** Shown after an account is deleted. Read in the browser so the home page can stay static. */
export function DeletedNotice() {
  const deleted = useSearchParams().get("deleted");
  if (!deleted) return null;
  return (
    <p className="notice-success" role="status">
      Your account and all your listings are deleted. You can make a new account any time.
    </p>
  );
}
