"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { getSellerContactAction } from "@/lib/actions/contact";
import { WhatsAppIcon } from "./icons";

/**
 * The number is fetched on demand by a server action, so it never appears in
 * the page HTML and is only released to signed-in users.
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
            const result = await getSellerContactAction(listingId);
            if (result.ok) {
              window.open(result.url, "_blank", "noopener,noreferrer");
            } else {
              setError(result.error);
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
