import { Fragment } from "react";
import type { Listing } from "@/lib/types";
import { ListingCard } from "./listing-card";
import { SponsorCard } from "./sponsor-card";

/**
 * Feed grid that drops a sponsor card after every `every` listings so the
 * monetisation slot stays visible without breaking the browsing rhythm.
 */
export function ListingsGrid({
  listings,
  every = 5,
  showSponsors = true,
}: {
  listings: Listing[];
  every?: number;
  showSponsors?: boolean;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {listings.map((listing, index) => (
        <Fragment key={listing.id}>
          <ListingCard listing={listing} />
          {showSponsors && (index + 1) % every === 0 && index + 1 < listings.length && (
            <div className="sm:col-span-2">
              <SponsorCard compact />
            </div>
          )}
        </Fragment>
      ))}
    </div>
  );
}
