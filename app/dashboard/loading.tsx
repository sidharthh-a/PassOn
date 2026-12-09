export default function DashboardLoading() {
  return (
    <div className="shell max-w-3xl space-y-8 py-10 pb-16" aria-busy>
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="skeleton h-9 w-44" />
          <div className="skeleton h-3 w-56" />
        </div>
        <div className="skeleton h-11 w-11" />
      </div>
      <div className="skeleton h-44 w-full rounded-3xl" />
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="skeleton h-24 w-full rounded-3xl" />
        ))}
      </div>
      <span className="sr-only">Loading your passes…</span>
    </div>
  );
}
