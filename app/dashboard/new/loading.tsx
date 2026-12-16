export default function NewListingLoading() {
  return (
    <div className="shell max-w-xl space-y-6 page-pad" aria-busy>
      <div className="space-y-2">
        <div className="skeleton h-4 w-36" />
        <div className="skeleton h-9 w-44" />
        <div className="skeleton h-4 w-full max-w-sm" />
      </div>
      <div className="space-y-6 rounded-3xl border border-line p-5 sm:p-7">
        <div className="grid grid-cols-2 gap-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="skeleton h-12 w-full" />
          ))}
        </div>
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="space-y-2">
            <div className="skeleton h-4 w-24" />
            <div className="skeleton h-12 w-full" />
          </div>
        ))}
        <div className="skeleton h-12 w-full" />
      </div>
      <span className="sr-only">Loading form…</span>
    </div>
  );
}
