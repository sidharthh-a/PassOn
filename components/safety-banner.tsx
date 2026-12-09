import Link from "next/link";
import { ShieldIcon } from "./icons";

/** Short, always-visible reminder. Full guide lives on /safety. */
export function SafetyBanner({ className = "" }: { className?: string }) {
  return (
    <div
      className={`flex items-start gap-3 rounded-3xl border border-line px-4 py-3 text-sm ${className}`}
      role="note"
    >
      <ShieldIcon className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
      <p className="leading-relaxed text-muted">
        <strong className="font-medium text-ink">Trade safely:</strong> meet in a public place on or near
        campus, check the ticket before paying, and never send the full amount in advance to a stranger.{" "}
        <Link href="/safety" className="link whitespace-nowrap">
          More safety tips
        </Link>
      </p>
    </div>
  );
}
