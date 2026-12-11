"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { WhatsAppIcon } from "./icons";

/**
 * The number is fetched on demand by a route handler, so it never appears in the
 * page HTML and is only released to signed-in users. A blocked attempt answers
 * 429 with Retry-After on the reply itself.
 */
export function ContactSellerButton({
  listingId,
  signedIn,
  disabled,
  disabledReason,
}: {
  listingId: string;
  signedIn: boolean;
  disabled?: boolean;
  disabledReason?: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!signedIn) {
    return (
      <div>
        <Link href={`/login?next=/listings/${listingId}`} className="btn-primary min-h-12 w-full">
          <WhatsAppIcon className="size-5" aria-hidden />
          Sign in to contact seller
        </Link>
        <p className="hint text-center">We keep numbers private and only share them with signed-in students.</p>
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        disabled={disabled || isPending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            try {
              const response = await fetch("/api/contact", {
                method: "POST",
                headers: { "Content-Type": "application/json", Accept: "application/json" },
                body: JSON.stringify({ listingId }),
              });
              const result = (await response.json()) as { url?: string; error?: string };
              if (response.ok && result.url) {
                window.open(result.url, "_blank", "noopener,noreferrer");
              } else {
                setError(result.error ?? "This listing is no longer available.");
              }
            } catch {
              setError("We could not reach the site. Check your connection and try again.");
            }
          });
        }}
        className="btn-primary min-h-12 w-full"
        aria-busy={isPending}
      >
        <WhatsAppIcon className="size-5" aria-hidden />
        {isPending ? "Opening WhatsApp…" : "Contact seller on WhatsApp"}
      </button>
      <p className="hint text-center">
        {disabled && disabledReason ? disabledReason : "A WhatsApp chat opens with a ready-made message."}
      </p>
      {error && (
        <p className="error-text justify-center" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
