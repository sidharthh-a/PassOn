export default function EditListingLoading() {
  return (
    <div className="shell max-w-xl space-y-6 page-pad" aria-busy>
      <div className="space-y-2">
        <div className="skeleton h-5 w-36" />
        <div className="skeleton h-9 w-48" />
        <div className="skeleton h-3 w-72 max-w-full" />
      </div>
      <div className="space-y-5 rounded-3xl border border-line p-5 sm:p-7">
        <div className="skeleton h-4 w-20" />
        <div className="grid grid-cols-2 gap-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="skeleton h-12 w-full rounded-full" />
          ))}
        </div>
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="space-y-2">
            <div className="skeleton h-3 w-24" />
            <div className="skeleton h-12 w-full rounded-full" />
          </div>
        ))}
        <div className="skeleton h-12 w-full rounded-full sm:w-40" />
      </div>
      <span className="sr-only">Loading the edit form…</span>
    </div>
  );
}
