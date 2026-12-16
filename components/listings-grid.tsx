import type { Listing } from "@/lib/types";
import { ListingCard } from "./listing-card";

/** Two-column feed grid of listing cards. */
export function ListingsGrid({ listings }: { listings: Listing[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {listings.map((listing) => (
        <ListingCard key={listing.id} listing={listing} />
      ))}
    </div>
  );
}
