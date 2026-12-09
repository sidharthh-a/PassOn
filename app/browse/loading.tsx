import { ListingCardSkeleton } from "@/components/listing-card";

export default function BrowseLoading() {
  return (
    <div className="shell space-y-6 py-10 pb-16" aria-busy>
      <div className="space-y-3">
        <div className="skeleton h-9 w-56" />
        <div className="skeleton h-4 w-full max-w-md" />
      </div>
      <div className="skeleton h-12 w-full" />
      <div className="flex gap-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="skeleton h-11 w-24" />
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {Array.from({ length: 6 }).map((_, index) => (
          <ListingCardSkeleton key={index} />
        ))}
      </div>
      <span className="sr-only">Loading listings…</span>
    </div>
  );
}
