export default function DashboardLoading() {
  return (
    <div className="shell max-w-4xl space-y-6 py-8 pb-16" aria-busy>
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="skeleton h-8 w-40" />
          <div className="skeleton h-4 w-56" />
        </div>
        <div className="skeleton h-11 w-32" />
      </div>
      <div className="skeleton h-40 w-full rounded-2xl" />
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="skeleton h-28 w-full rounded-2xl" />
        ))}
      </div>
      <span className="sr-only">Loading your passes…</span>
    </div>
  );
}
