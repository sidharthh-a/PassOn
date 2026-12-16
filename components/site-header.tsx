"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { signOutAction } from "@/lib/actions/auth";
import { CloseIcon, LogOutIcon, MenuIcon, PlusIcon, UserIcon } from "./icons";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

const NAV = [
  { href: "/browse", label: "Browse" },
  { href: "/safety", label: "Safety" },
  { href: "/about", label: "About" },
];

/* Longest prefixes first so /dashboard/new wins over /dashboard. */
const TITLES: [string, string][] = [
  ["/dashboard/new", "Post a pass"],
  ["/dashboard", "Your passes"],
  ["/browse", "Browse"],
  ["/safety", "Safety tips"],
  ["/about", "About"],
  ["/terms", "Terms"],
  ["/privacy", "Privacy"],
  ["/login", "Sign in"],
  ["/admin", "Moderation"],
  ["/listings", "Pass"],
];

function titleFor(pathname: string): string {
  if (pathname === "/") return "Home";
  const hit = TITLES.find(([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  return hit ? hit[1] : "PassOn KTR";
}

/**
 * Signed-in state is fetched after paint from /api/me, so the pages that
 * render this header never read cookies and can stay static.
 */
function useUserEmail(): string | null {
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/me", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : { email: null }))
      .then((data: { email?: string | null }) => {
        if (alive) setEmail(data.email ?? null);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  return email;
}

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const userEmail = useUserEmail();
  const title = titleFor(pathname);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-50">
      <div className="border-b border-line bg-paper/85 backdrop-blur">
        {/* Desktop */}
        <div className="shell hidden h-16 items-center justify-between gap-4 md:flex">
          <Link href="/" className="flex items-center gap-2.5" aria-label="PassOn KTR home">
            <Logo size={36} />
            <span className="text-[15px] font-semibold tracking-tight">PassOn KTR</span>
          </Link>

          <nav className="flex items-center gap-1" aria-label="Main">
            {NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full px-3 py-2 text-sm transition ${
                    active ? "font-medium text-ink" : "text-muted hover:text-ink"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            {userEmail ? (
              <>
                <Link href="/dashboard" className="btn-secondary min-h-10 px-4 text-[13px]">
                  Dashboard
                </Link>
                <form action={signOutAction}>
                  <button type="submit" className="icon-btn" aria-label="Sign out" title="Sign out">
                    <LogOutIcon className="size-5" />
                  </button>
                </form>
              </>
            ) : (
              <Link href="/login" className="btn-primary min-h-10 px-5 text-[13px]">
                Sign in
              </Link>
            )}
          </div>
        </div>

        {/* Mobile: profile left, dark page-title pill centre, menu right */}
        <div className="shell flex h-14 items-center justify-between gap-2 md:hidden">
          <Link
            href={userEmail ? "/dashboard" : "/login"}
            aria-label={userEmail ? "Your passes" : "Sign in"}
            className="grid size-11 place-items-center rounded-full border border-line text-muted transition active:scale-95"
          >
            <UserIcon className="size-5" />
          </Link>

          <span className="truncate rounded-full bg-solid px-4 py-2 text-[13px] font-medium text-solid-ink">
            {title}
          </span>

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            className="grid size-11 place-items-center rounded-full border border-line text-ink transition active:scale-95"
          >
            {open ? <CloseIcon className="size-5" /> : <MenuIcon className="size-5" />}
          </button>
        </div>
      </div>

      {open && (
        <>
          <button
            type="button"
            aria-hidden
            tabIndex={-1}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 bg-ink/20 backdrop-blur-[2px] md:hidden"
          />
          <div
            id="mobile-menu"
            className="fixed inset-x-4 top-[68px] z-50 rounded-3xl border border-line bg-card p-3 shadow-soft md:hidden"
          >
            <ul className="space-y-0.5">
              {NAV.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="flex min-h-11 items-center rounded-full px-4 text-sm text-ink transition hover:bg-surface"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/dashboard/new"
                  className="flex min-h-11 items-center gap-2 rounded-full px-4 text-sm text-ink transition hover:bg-surface"
                >
                  <PlusIcon className="size-4" />
                  Post a pass
                </Link>
              </li>
              {userEmail && (
                <li>
                  <Link
                    href="/dashboard"
                    className="flex min-h-11 items-center rounded-full px-4 text-sm text-ink transition hover:bg-surface"
                  >
                    Your passes
                  </Link>
                </li>
              )}
            </ul>

            <div className="mt-2 flex items-center justify-between gap-2 border-t border-line px-1 pt-3">
              <ThemeToggle />
              {userEmail ? (
                <form action={signOutAction}>
                  <button type="submit" className="btn-secondary min-h-10 px-4 text-[13px]">
                    <LogOutIcon className="size-4" />
                    Sign out
                  </button>
                </form>
              ) : (
                <Link href="/login" className="btn-primary min-h-10 px-5 text-[13px]">
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </>
      )}
    </header>
  );
}
