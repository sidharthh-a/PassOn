import Link from "next/link";

/**
 * Reserved space for local businesses (cafes, print shops around KTR).
 * Deliberately static — no third-party ad scripts or tracking yet.
 */
export function SponsorCard({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-3xl border border-line p-5">
        <div>
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Sponsored</p>
          <p className="mt-1.5 text-sm font-medium">Your cafe or print shop here</p>
          <p className="mt-0.5 text-xs text-muted">Reach students around Kattankulathur.</p>
        </div>
        <Link href="/about#sponsors" className="btn-secondary min-h-10 shrink-0 px-4 text-xs">
          Details
        </Link>
      </div>
    );
  }

  return (
    <section
      className="flex flex-col gap-4 rounded-3xl border border-line p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
      aria-label="Sponsor slot"
    >
      <div>
        <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Sponsored</p>
        <h2 className="mt-1.5 text-lg font-medium">Room for a local business</h2>
        <p className="mt-1 max-w-md text-sm leading-relaxed text-muted">
          Cafes, print shops, stationery stores and coaching centres around KTR can sit right here. No ad
          scripts, no pop-ups — just one honest card.
        </p>
      </div>
      <Link href="/about#sponsors" className="btn-secondary shrink-0">
        Sponsor this slot
      </Link>
    </section>
  );
}
