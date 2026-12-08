import Link from "next/link";
import { ShieldIcon } from "./icons";

/** Short, always-visible reminder. Full guide lives on /safety. */
export function SafetyBanner({ className = "" }: { className?: string }) {
  return (
    <div
      className={`callout flex items-start gap-3 ${className}`}
      role="note"
    >
      <ShieldIcon className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
      <p className="text-ink/90">
        <strong className="font-semibold">Trade safely:</strong> meet in a public place on or near campus,
        check the ticket before paying, and never send the full amount in advance to a stranger.{" "}
        <Link href="/safety" className="link">
          More safety tips
        </Link>
      </p>
    </div>
  );
}
