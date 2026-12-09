import Link from "next/link";

/** Ticket plus a small plant, drawn in thin black lines on a lavender circle. */
function EmptyIllustration() {
  return (
    <div className="grid size-32 place-items-center rounded-full bg-lavender text-lavender-ink">
      <svg viewBox="0 0 96 96" className="size-24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        <path
          d="M30 30h40a4 4 0 0 1 4 4v6a6 6 0 0 0 0 12v6a4 4 0 0 1-4 4H30a4 4 0 0 1-4-4v-6a6 6 0 0 0 0-12v-6a4 4 0 0 1 4-4Z"
          strokeLinejoin="round"
        />
        <path d="M42 30v4M42 46v4M42 62v4" strokeDasharray="1 3" strokeLinecap="round" />
        <path d="M52 40h10M52 47h6" strokeLinecap="round" />
        <path d="M74 78h-14l1.5-12h11L74 78Z" strokeLinejoin="round" />
        <path d="M67 66c0-6-3-9-7-10M67 66c0-5 3-9 7-10M67 66v-6" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-line px-6 py-14 text-center">
      <EmptyIllustration />
      <h2 className="text-base font-medium">{title}</h2>
      <p className="max-w-sm text-sm leading-relaxed text-muted">{description}</p>
      {action && (
        <Link href={action.href} className="btn-primary mt-1 px-6">
          {action.label}
        </Link>
      )}
    </div>
  );
}
