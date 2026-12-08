import Link from "next/link";

/**
 * Reserved space for local businesses (cafes, print shops around KTR).
 * Deliberately static — no third-party ad scripts or tracking yet.
 */
export function SponsorCard({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <div className="card flex items-center justify-between gap-3 border-dashed bg-surface-2/60 p-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">Sponsored slot</p>
          <p className="mt-1 text-sm font-semibold text-ink">Your cafe or print shop here</p>
          <p className="mt-0.5 text-xs text-muted">Reach students around Kattankulathur.</p>
        </div>
        <Link href="/about#sponsors" className="btn-secondary shrink-0 text-xs">
          Details
        </Link>
      </div>
    );
  }

  return (
    <section className="card overflow-hidden border-dashed" aria-label="Sponsor slot">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">Sponsored slot</p>
          <h2 className="mt-1.5 text-lg font-bold">Room for a local business</h2>
          <p className="mt-1 max-w-md text-sm leading-relaxed text-muted">
            Cafes, print shops, stationery stores and coaching centres around KTR can sit right here.
            No ad scripts, no pop-ups — just one honest card.
          </p>
        </div>
        <Link href="/about#sponsors" className="btn-secondary shrink-0">
          Sponsor this slot
        </Link>
      </div>
    </section>
  );
}
