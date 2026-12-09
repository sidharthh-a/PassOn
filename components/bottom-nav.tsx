"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HomeIcon, PlusIcon, SearchIcon, ShieldIcon, TicketIcon } from "./icons";

const ITEMS = [
  { href: "/", label: "Home", Icon: HomeIcon },
  { href: "/browse", label: "Browse", Icon: SearchIcon },
  { href: "/dashboard/new", label: "Sell", Icon: PlusIcon },
  { href: "/dashboard", label: "My passes", Icon: TicketIcon },
  { href: "/safety", label: "Safety", Icon: ShieldIcon },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href === "/dashboard") return pathname === "/dashboard" || pathname.startsWith("/dashboard/listings");
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Thumb-reach navigation for phones; hidden from md upwards. */
export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile"
      className="fixed inset-x-0 bottom-0 z-40 md:hidden"
      style={{ paddingBottom: "max(env(safe-area-inset-bottom), 0.5rem)" }}
    >
      <ul className="mx-auto mb-1 flex max-w-md items-stretch justify-between gap-1 rounded-full border border-line bg-card/95 px-2 py-1.5 shadow-soft backdrop-blur">
        {ITEMS.map(({ href, label, Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1 text-[10px] transition ${
                  active ? "font-medium text-ink" : "text-muted"
                }`}
              >
                <span
                  className={`grid size-9 place-items-center rounded-full transition ${
                    active ? "bg-solid text-solid-ink" : "text-muted"
                  }`}
                >
                  <Icon className="size-[18px]" />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line pb-28 md:pb-0">
      <div className="shell grid gap-8 py-10 sm:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-full bg-solid text-[13px] font-semibold text-solid-ink">
              P
            </span>
            <span className="text-sm font-semibold">PassOn KTR</span>
          </div>
          <p className="mt-3 max-w-xs text-xs leading-relaxed text-muted">
            A noticeboard for spare tickets around Kattankulathur. We connect students — the deal itself
            happens between you and the other person.
          </p>
        </div>
        <div>
          <h2 className="eyebrow">Explore</h2>
          <ul className="mt-3 space-y-2 text-xs">
            {[
              ["Browse passes", "/browse"],
              ["Post a pass", "/dashboard/new"],
              ["Safety tips", "/safety"],
            ].map(([label, href]) => (
              <li key={href}>
                <Link href={href} className="text-muted transition hover:text-ink">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="eyebrow">The fine print</h2>
          <ul className="mt-3 space-y-2 text-xs">
            {[
              ["About", "/about"],
              ["Terms", "/terms"],
              ["Privacy", "/privacy"],
            ].map(([label, href]) => (
              <li key={href}>
                <Link href={href} className="text-muted transition hover:text-ink">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="shell flex flex-col gap-2 border-t border-line py-5 text-[11px] text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} PassOn KTR. Made around Kattankulathur, Chennai.</p>
        <p>PassOn KTR is a noticeboard, not a ticket seller.</p>
      </div>
    </footer>
  );
}
