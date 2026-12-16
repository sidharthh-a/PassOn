export default function ListingLoading() {
  return (
    <div className="shell max-w-2xl space-y-5 page-pad" aria-busy>
      <div className="skeleton h-5 w-28" />
      <div className="overflow-hidden rounded-3xl border border-line">
        <div className="space-y-6 p-5 sm:p-7">
          <div className="skeleton h-3 w-20" />
          <div className="space-y-2">
            <div className="skeleton h-8 w-3/4" />
            <div className="skeleton h-4 w-1/2" />
          </div>
          <div className="skeleton h-36 w-full rounded-2xl" />
          <div className="flex items-center gap-3">
            <div className="skeleton size-10" />
            <div className="space-y-2">
              <div className="skeleton h-4 w-32" />
              <div className="skeleton h-3 w-48" />
            </div>
          </div>
        </div>
        <div className="space-y-3 border-t border-line p-5 sm:p-7">
          <div className="skeleton h-12 w-full" />
        </div>
      </div>
      <div className="skeleton h-40 w-full rounded-3xl" />
      <span className="sr-only">Loading pass…</span>
    </div>
  );
}
