import Link from "next/link";
import { formatEventDate, formatPrice, CATEGORY_META } from "@/lib/format";
import type { Listing } from "@/lib/types";
import { ClockIcon, ShieldIcon, SparkIcon } from "./icons";

export function ListingCard({ listing }: { listing: Listing }) {
  const meta = CATEGORY_META[listing.category];
  const sold = listing.status === "sold";

  return (
    <Link
      href={`/listings/${listing.id}`}
      className={`card card-hover group flex flex-col gap-3 p-4 ${sold ? "opacity-70" : ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="badge bg-surface-2 text-muted">
              <span aria-hidden>{meta.emoji}</span> {meta.label}
            </span>
            {listing.is_boosted && !sold && (
              <span className="badge bg-accent-soft text-accent">
                <SparkIcon className="size-3" aria-hidden /> Boosted
              </span>
            )}
            {sold && <span className="badge bg-danger-soft text-danger">Sold</span>}
          </div>
          <h3 className="mt-2 truncate text-[15px] font-semibold leading-snug group-hover:text-brand">
            {listing.title}
          </h3>
          <p className="mt-0.5 truncate text-sm text-muted">{listing.route}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-lg font-bold tabular-nums">{formatPrice(listing.price)}</p>
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted">asking</p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-line pt-3 text-xs text-muted">
        <span className="inline-flex min-w-0 items-center gap-1.5">
          <ClockIcon className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate">{formatEventDate(listing.event_at)}</span>
        </span>
        {listing.seller?.is_verified ? (
          <span className="inline-flex shrink-0 items-center gap-1 font-medium text-brand">
            <ShieldIcon className="size-3.5" aria-hidden />
            Verified
          </span>
        ) : (
          <span className="truncate text-muted">{listing.seller?.display_name ?? "Student"}</span>
        )}
      </div>
    </Link>
  );
}

export function ListingCardSkeleton() {
  return (
    <div className="card space-y-3 p-4" aria-hidden>
      <div className="flex items-start justify-between gap-3">
        <div className="w-full space-y-2">
          <div className="skeleton h-4 w-16" />
          <div className="skeleton h-4 w-3/4" />
          <div className="skeleton h-3 w-1/2" />
        </div>
        <div className="skeleton h-5 w-12" />
      </div>
      <div className="skeleton h-3 w-2/3" />
    </div>
  );
}
