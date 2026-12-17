import Link from "next/link";
import { Suspense } from "react";
import { CategoryIcon } from "@/components/category-icon";
import { DeletedNotice } from "@/components/deleted-notice";
import { ArrowRightIcon, CheckIcon, ClockIcon, PlusIcon, ShieldIcon, TicketIcon } from "@/components/icons";
import { HomeFeed, HomeFeedSkeleton } from "@/components/home-feed";
import { SafetyBanner } from "@/components/safety-banner";
import { CATEGORY_META } from "@/lib/format";
import { buildMetadata } from "@/lib/metadata";
import { CATEGORIES } from "@/lib/types";

// Cached for a minute; listing actions expire the "listings" tag at once.
export const revalidate = 60;

export const metadata = buildMetadata({
  title: "PassOn — pass on your spare ticket",
  description:
    "A noticeboard for students to pass on spare train, bus, movie and event tickets, then meet safely to hand them over.",
  path: "/",
  fullTitle: true,
});

const STEPS = [
  {
    title: "Post the spare pass",
    body: "One form: what it is, when it is, what you want for it. Your WhatsApp number stays hidden.",
  },
  {
    title: "Someone browsing the board finds it",
    body: "Students filter by train, bus, movie or fest, plus the route and the exact date they are travelling.",
  },
  {
    title: "They tap Contact seller",
    body: "A WhatsApp chat opens with a ready-made message. You take it from there — publicly, please.",
  },
];

export default function HomePage() {
  return (
    <div>
      {/* ---------------------------------------------------------------- hero */}
      <section className="border-b border-line">
        <div className="shell grid gap-12 py-14 md:grid-cols-[1.1fr_0.9fr] md:items-center md:py-20">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1 text-xs text-muted">
              <span className="size-1.5 rounded-full bg-ink" aria-hidden />
              Train, bus, movie and event passes
            </p>

            <h1 className="mt-6 text-[2.4rem] leading-[1.02] font-semibold tracking-[-0.03em] sm:text-5xl md:text-[3.6rem]">
              Your spare ticket deserves a second trip.
            </h1>

            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted">
              Spare train and bus seats, movie shows and event passes — passed on between students. No
              middlemen, no booking fees.
            </p>

            <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
              <Link href="/browse" className="btn-primary px-6 text-[15px]">
                Browse passes
                <ArrowRightIcon className="size-4" aria-hidden />
              </Link>
              <Link href="/dashboard/new" className="btn-secondary px-6 text-[15px]">
                Post a pass
                <PlusIcon className="size-4" aria-hidden />
              </Link>
            </div>
          </div>

          {/* Sample pass card */}
          <div className="rounded-3xl border border-line p-6 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <span className="tag">Sample pass</span>
              <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-muted">
                <TicketIcon className="size-3.5" aria-hidden />
                Bus
              </span>
            </div>

            <p className="mt-7 text-xl leading-snug font-medium">Bus seat · Origin → Destination</p>
            <p className="mt-2 flex items-center gap-2 text-sm text-muted">
              <ClockIcon className="size-4" aria-hidden />
              Tomorrow · 9:20 pm
            </p>

            <div className="mt-6 flex items-end justify-between gap-3 border-t border-line pt-4">
              <span className="eyebrow">Asking</span>
              <span className="text-2xl font-medium tabular-nums">₹150</span>
            </div>

            <p className="mt-5 flex items-start gap-2 rounded-2xl bg-surface px-3 py-2.5 text-xs leading-relaxed text-muted">
              <ShieldIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              WhatsApp shared only with signed-in buyers
            </p>
          </div>
        </div>
      </section>

      <div className="shell space-y-16 pt-12 pb-[var(--page-bottom)]">
        <Suspense fallback={null}>
          <DeletedNotice />
        </Suspense>

        {/* ------------------------------------------------------------- categories */}
        <section aria-labelledby="categories-heading">
          <div className="flex items-end justify-between gap-3">
            <h2 id="categories-heading" className="text-xl font-semibold tracking-tight sm:text-2xl">
              What are you passing on?
            </h2>
            <Link href="/browse" className="text-xs text-muted underline decoration-line underline-offset-4 hover:text-ink">
              All passes
            </Link>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {CATEGORIES.map((category) => (
              <Link
                key={category}
                href={`/browse?category=${category}`}
                className="group flex flex-col gap-3 rounded-3xl border border-line p-4 transition hover:border-ink/25 hover:shadow-soft sm:p-5"
              >
                <span className="grid size-10 place-items-center rounded-full border border-line text-ink">
                  <CategoryIcon category={category} className="size-5" />
                </span>
                <span className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
                  {CATEGORY_META[category].label}
                  {category === "train" && <span className="tag">Heads-up only</span>}
                </span>
                <span className="text-xs leading-relaxed text-muted">{CATEGORY_META[category].blurb}</span>
              </Link>
            ))}
          </div>
        </section>

        <SafetyBanner />

        {/* ---------------------------------------------------------------- feed */}
        <Suspense fallback={<HomeFeedSkeleton />}>
          <HomeFeed />
        </Suspense>


        {/* ----------------------------------------------------------- how it works */}
        <section aria-labelledby="how-heading">
          <h2 id="how-heading" className="text-xl font-semibold tracking-tight sm:text-2xl">
            How PassOn works
          </h2>
          <ol className="relative mt-6 grid gap-6 md:grid-cols-3 md:gap-8">
            <span className="absolute top-4 right-4 left-4 hidden h-px bg-line md:block" aria-hidden />
            {STEPS.map((step, index) => (
              <li key={step.title} className="relative">
                <span className="grid size-8 place-items-center rounded-full border border-line bg-paper text-xs font-medium tabular-nums">
                  {index + 1}
                </span>
                <h3 className="mt-4 text-sm font-medium">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="flex flex-col items-start gap-5 rounded-3xl bg-surface p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <ShieldIcon className="mt-0.5 size-5 shrink-0 text-muted" aria-hidden />
            <div>
              <h2 className="font-medium">We connect, we do not sell</h2>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted">
                PassOn never takes payment and never verifies a ticket. Before you pay anyone, read the{" "}
                <Link href="/safety" className="link">
                  safety tips
                </Link>
                — and remember that train tickets cannot be transferred informally.
              </p>
            </div>
          </div>
          <Link href="/safety" className="btn-primary shrink-0 px-5 text-[13px]">
            <CheckIcon className="size-4" aria-hidden />
            Read the rules
          </Link>
        </section>
      </div>
    </div>
  );
}
