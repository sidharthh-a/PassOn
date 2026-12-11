export default function ListingLoading() {
  return (
    <div className="shell max-w-2xl space-y-5 py-10 pb-16" aria-busy>
      <div className="skeleton h-4 w-28" />
      <div className="rounded-3xl border border-line">
        <div className="space-y-6 p-5 sm:p-7">
          <div className="skeleton h-3 w-24" />
          <div className="space-y-2">
            <div className="skeleton h-8 w-4/5" />
            <div className="skeleton h-4 w-1/2" />
          </div>
          <div className="skeleton h-36 w-full rounded-2xl" />
          <div className="skeleton h-4 w-2/3" />
          <div className="flex items-center gap-3 border-t border-line pt-4">
            <div className="skeleton size-10 rounded-full" />
            <div className="space-y-2">
              <div className="skeleton h-4 w-32" />
              <div className="skeleton h-3 w-48" />
            </div>
          </div>
        </div>
        <div className="space-y-3 border-t border-line p-5 sm:p-7">
          <div className="skeleton h-12 w-full" />
          <div className="skeleton h-4 w-40" />
        </div>
      </div>
      <div className="skeleton h-40 w-full rounded-3xl" />
      <span className="sr-only">Loading this pass…</span>
    </div>
  );
}
