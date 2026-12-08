import Link from "next/link";
import { signOutAction } from "@/lib/actions/auth";
import { LogOutIcon } from "./icons";
import { ThemeToggle } from "./theme-toggle";

const NAV = [
  { href: "/browse", label: "Browse" },
  { href: "/safety", label: "Safety" },
  { href: "/about", label: "About" },
];

export function SiteHeader({ userEmail }: { userEmail: string | null }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/85 backdrop-blur">
      <div className="shell flex h-16 items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5" aria-label="PassOn KTR home">
          <span className="grid size-9 place-items-center rounded-xl bg-brand text-base font-black text-brand-ink">
            P
          </span>
          <span className="text-[17px] font-bold tracking-tight">
            PassOn <span className="text-brand">KTR</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:bg-surface-2 hover:text-ink"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {userEmail ? (
            <>
              <Link href="/dashboard" className="btn-secondary hidden sm:inline-flex">
                Dashboard
              </Link>
              <form action={signOutAction}>
                <button
                  type="submit"
                  className="inline-flex size-10 items-center justify-center rounded-full border border-line bg-surface text-muted transition hover:text-ink"
                  aria-label="Sign out"
                  title="Sign out"
                >
                  <LogOutIcon className="size-5" />
                </button>
              </form>
            </>
          ) : (
            <Link href="/login" className="btn-primary">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
