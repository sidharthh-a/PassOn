"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HomeIcon, PlusIcon, SearchIcon, ShieldIcon, TicketIcon } from "./icons";
import { Logo } from "./logo";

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
      className="fixed inset-x-0 bottom-0 z-40 px-3 md:hidden"
      style={{ paddingBottom: "calc(var(--nav-gap) + env(safe-area-inset-bottom, 0px))" }}
    >
      <ul className="mx-auto flex h-[var(--nav-h)] max-w-md items-stretch justify-between gap-1 rounded-full border border-line bg-card/95 px-2 py-1.5 shadow-soft backdrop-blur">
        {ITEMS.map(({ href, label, Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                prefetch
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
    <footer className="mt-12 border-t border-line pb-[var(--nav-space)] md:pb-0">
      <div className="shell grid gap-8 py-10 sm:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <Logo size={32} />
            <span className="text-sm font-semibold">PassOn</span>
          </div>
          <p className="mt-3 max-w-xs text-xs leading-relaxed text-muted">
            A noticeboard for students to pass on spare tickets. We connect students — the deal
            itself happens between you and the other person.
          </p>
        </div>
        <div>
          <h2 className="eyebrow">Explore</h2>
          <ul className="mt-1 text-xs">
            {[
              ["Browse passes", "/browse"],
              ["Post a pass", "/dashboard/new"],
              ["Safety tips", "/safety"],
            ].map(([label, href]) => (
              <li key={href}>
                <Link href={href} prefetch className="flex min-h-11 items-center text-muted transition hover:text-ink">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="eyebrow">The fine print</h2>
          <ul className="mt-1 text-xs">
            {[
              ["About", "/about"],
              ["Terms", "/terms"],
              ["Privacy", "/privacy"],
            ].map(([label, href]) => (
              <li key={href}>
                <Link href={href} prefetch className="flex min-h-11 items-center text-muted transition hover:text-ink">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="shell flex flex-col gap-2 border-t border-line py-5 text-[11px] text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} PassOn.</p>
        <p>PassOn is a noticeboard, not a ticket seller.</p>
      </div>
    </footer>
  );
}
