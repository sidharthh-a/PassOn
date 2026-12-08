import { ListingCardSkeleton } from "@/components/listing-card";

export default function BrowseLoading() {
  return (
    <div className="shell space-y-6 py-8 pb-16" aria-busy>
      <div className="space-y-2">
        <div className="skeleton h-8 w-48" />
        <div className="skeleton h-4 w-full max-w-md" />
      </div>
      <div className="skeleton h-11 w-full" />
      <div className="flex gap-2">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="skeleton h-9 w-24 rounded-full" />
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 6 }).map((_, index) => (
          <ListingCardSkeleton key={index} />
        ))}
      </div>
      <span className="sr-only">Loading listings…</span>
    </div>
  );
}
