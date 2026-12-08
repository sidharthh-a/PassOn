import Link from "next/link";
import { HomeIcon, PlusIcon, SearchIcon, ShieldIcon, TicketIcon } from "./icons";

const ITEMS = [
  { href: "/", label: "Home", Icon: HomeIcon },
  { href: "/browse", label: "Browse", Icon: SearchIcon },
  { href: "/dashboard/new", label: "Sell", Icon: PlusIcon, primary: true },
  { href: "/dashboard", label: "My passes", Icon: TicketIcon },
  { href: "/safety", label: "Safety", Icon: ShieldIcon },
];


/** Thumb-reach navigation for phones; hidden from md upwards. */
export function BottomNav() {
  return (
    <nav
      aria-label="Mobile"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto flex max-w-lg items-stretch justify-between px-2">
        {ITEMS.map(({ href, label, Icon, primary }) => (
          <li key={href} className="flex-1">
            <Link
              href={href}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[11px] font-medium transition ${
                primary ? "text-brand" : "text-muted hover:text-ink"
              }`}
            >
              <span
                className={
                  primary
                    ? "grid size-9 place-items-center rounded-full bg-brand text-brand-ink"
                    : "grid size-9 place-items-center"
                }
              >
                <Icon className="size-5" />
              </span>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-surface/60 pb-20 md:pb-0">
      <div className="shell grid gap-8 py-10 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg bg-brand text-sm font-black text-brand-ink">
              P
            </span>
            <span className="font-bold">PassOn KTR</span>
          </div>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">
            A noticeboard for spare tickets around Kattankulathur. We connect students — the deal itself
            happens between you and the other person.
          </p>
        </div>
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">Explore</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {[
              ["Browse passes", "/browse"],
              ["Post a pass", "/dashboard/new"],
              ["Safety tips", "/safety"],
            ].map(([label, href]) => (
              <li key={href}>
                <Link href={href} className="text-ink/80 hover:text-brand">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">The fine print</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {[
              ["About", "/about"],
              ["Terms", "/terms"],
              ["Privacy", "/privacy"],
            ].map(([label, href]) => (
              <li key={href}>
                <Link href={href} className="text-ink/80 hover:text-brand">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="shell flex flex-col gap-2 border-t border-line py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} PassOn KTR. Made around Kattankulathur, Chennai.</p>
        <p>PassOn KTR is a noticeboard, not a ticket seller.</p>
      </div>
    </footer>
  );
}
