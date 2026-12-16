import Link from "next/link";
import { ArrowRightIcon } from "@/components/icons";
import { EmptyState } from "@/components/empty-state";
import { ListingCardSkeleton } from "@/components/listing-card";
import { ListingsGrid } from "@/components/listings-grid";
import { SetupNotice } from "@/components/setup-notice";
import { getHomeData } from "@/lib/listings";

export function HomeFeedSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2" aria-hidden>
      {Array.from({ length: 4 }).map((_, index) => (
        <ListingCardSkeleton key={index} />
      ))}
    </div>
  );
}

/** Streamed part of the home page: cached for 60 s, tagged "listings". */
export async function HomeFeed() {
  const { listings, configured, liveTotal } = await getHomeData();

  if (!configured) {
    return (
      <section aria-label="Feed status">
        <SetupNotice />
      </section>
    );
  }

  return (
    <>
      <section aria-labelledby="soon-heading">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 id="soon-heading" className="text-xl font-semibold tracking-tight sm:text-2xl">
              Leaving soon
            </h2>
            <p className="mt-1 text-sm text-muted">
              {liveTotal !== null && liveTotal > 0
                ? `${liveTotal} live pass${liveTotal === 1 ? "" : "es"} · boosted first, then the closest date.`
                : "Boosted passes first, then whatever is closest."}
            </p>
          </div>
          {listings.length > 0 && (
            <Link href="/browse" className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink">
              See all
              <ArrowRightIcon className="size-3.5" aria-hidden />
            </Link>
          )}
        </div>

        <div className="mt-5">
          {listings.length > 0 ? (
            <ListingsGrid listings={listings} every={5} />
          ) : (
            <EmptyState
              title="No live passes yet"
              description="Be the first to post one — a train seat you will not use, or a fest pass you cannot attend. It takes under a minute."
              action={{ href: "/dashboard/new", label: "Post the first pass" }}
            />
          )}
        </div>
      </section>
    </>
  );
}
