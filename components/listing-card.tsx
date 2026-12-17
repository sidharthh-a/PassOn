import Link from "next/link";
import { BOOST_ENABLED } from "@/lib/config";
import { CATEGORY_META, formatEventDate, formatPrice } from "@/lib/format";
import type { Listing } from "@/lib/types";
import { CategoryIcon } from "./category-icon";
import { CheckCircleIcon, ClockIcon } from "./icons";

export function ListingCard({ listing }: { listing: Listing }) {
  const meta = CATEGORY_META[listing.category];
  const sold = listing.status === "sold";
  const alert = listing.category === "train" && listing.price === 0;
  const boosted = BOOST_ENABLED && listing.is_boosted && !sold;

  return (
    <article
      className={`flex flex-col gap-3.5 border p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-soft active:scale-[0.995] ${
        boosted
          ? "rounded-3xl border-lavender bg-lavender text-lavender-ink"
          : "rounded-3xl border-line bg-card"
      } ${sold ? "opacity-60" : ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.14em] opacity-80">
              <CategoryIcon category={listing.category} className="size-3.5" />
              {meta.label}
            </span>
            {alert && <span className="tag">Heads-up only</span>}
            {sold && <span className="tag">Sold</span>}
          </div>

          <h3 className="text-[15px] font-medium leading-snug">
            <Link href={`/listings/${listing.id}`} className="transition hover:opacity-70">
              {listing.title}
            </Link>
          </h3>
          <p className="truncate text-sm opacity-80">{listing.route}</p>
        </div>

        {!alert && (
          <span className="shrink-0 rounded-full border border-current/20 px-3 py-1 text-sm font-medium tabular-nums">
            {formatPrice(listing.price)}
          </span>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-current/10 pt-3 text-xs opacity-80">
        <span className="inline-flex min-w-0 items-center gap-1.5">
          <ClockIcon className="size-3.5 shrink-0" />
          <span className="truncate">{formatEventDate(listing.event_at)}</span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1.5">
          {listing.seller?.is_verified && <CheckCircleIcon className="size-3.5" />}
          <span className="truncate">
            {listing.seller?.display_name ?? "Student"}
          </span>
        </span>
      </div>

      <Link
        href={`/listings/${listing.id}`}
        className="inline-flex min-h-11 items-center justify-center rounded-full bg-solid px-5 text-sm font-medium text-solid-ink transition active:scale-[0.98]"
      >
        Contact seller
      </Link>
    </article>
  );
}

export function ListingCardSkeleton() {
  return (
    <div className="flex flex-col gap-3.5 rounded-3xl border border-line p-5" aria-hidden>
      <div className="flex items-start justify-between gap-3">
        <div className="w-full space-y-2">
          <div className="skeleton h-3 w-20" />
          <div className="skeleton h-4 w-3/4" />
          <div className="skeleton h-3 w-1/2" />
        </div>
        <div className="skeleton h-7 w-14" />
      </div>
      <div className="skeleton h-3 w-2/3" />
      <div className="skeleton h-11 w-full" />
    </div>
  );
}
