import Link from "next/link";
import { CategoryIcon } from "@/components/category-icon";
import { ArrowRightIcon, CheckIcon, ClockIcon, PlusIcon, ShieldIcon, TicketIcon } from "@/components/icons";
import { EmptyState } from "@/components/empty-state";
import { ListingsGrid } from "@/components/listings-grid";
import { SafetyBanner } from "@/components/safety-banner";
import { SetupNotice } from "@/components/setup-notice";
import { SponsorCard } from "@/components/sponsor-card";
import { CATEGORY_META } from "@/lib/format";
import { getFeed, getLiveCount } from "@/lib/listings";
import { CATEGORIES } from "@/lib/types";

export const dynamic = "force-dynamic";

const STEPS = [
  {
    title: "Post the spare pass",
    body: "One form: what it is, when it is, what you want for it. Your WhatsApp number stays hidden.",
  },
  {
    title: "Someone browsing nearby finds it",
    body: "Students filter by train, bus, movie or fest, plus the exact date they are travelling.",
  },
  {
    title: "They tap Contact seller",
    body: "A WhatsApp chat opens with a ready-made message. You take it from there — publicly, please.",
  },
];

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ deleted?: string }>;
}) {
  const [{ listings, configured }, liveTotal] = await Promise.all([getFeed({ limit: 6 }), getLiveCount()]);
  const { deleted } = await searchParams;
  // The counter shows the board total, not the six cards fetched above.
  const liveCount = liveTotal ?? listings.length;

  return (
    <div className="pb-16">
      {/* ---------------------------------------------------------------- hero */}
      <section className="border-b border-line">
        <div className="shell grid gap-12 py-14 md:grid-cols-[1.1fr_0.9fr] md:items-center md:py-20">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1 text-xs text-muted">
              <span className="size-1.5 rounded-full bg-ink" aria-hidden />
              Around Kattankulathur, Chennai
            </p>

            <h1 className="mt-6 text-[2.4rem] leading-[1.02] font-semibold tracking-[-0.03em] sm:text-5xl md:text-[3.6rem]">
              Your spare ticket deserves a second trip.
            </h1>

            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted">
              Train seats, bus seats, movie shows and fest passes that would otherwise go waste — passed
              on between students around KTR. No middlemen, no booking fees.
            </p>

            <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
              <Link href="/browse" className="btn-primary min-h-12 px-6 text-[15px]">
                Browse passes
                <ArrowRightIcon className="size-4" aria-hidden />
              </Link>
              <Link href="/dashboard/new" className="btn-secondary min-h-12 px-6 text-[15px]">
                Post a pass
                <PlusIcon className="size-4" aria-hidden />
              </Link>
            </div>

            {configured && liveCount > 0 && (
              <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-line px-3 py-1 text-xs text-muted">
                <span className="size-1.5 rounded-full bg-ink" aria-hidden />
                {liveCount} pass{liveCount === 1 ? "" : "es"} live right now
              </p>
            )}
            {configured && liveCount === 0 && (
              <Link
                href="/dashboard/new"
                className="mt-5 inline-flex items-center gap-2 rounded-full border border-line px-3 py-1 text-xs text-ink transition hover:border-ink/30"
              >
                <PlusIcon className="size-3.5" aria-hidden />
                No passes live yet — post the first one
              </Link>
            )}
            {!configured && (
              <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-line px-3 py-1 text-xs text-muted">
                <span className="size-1.5 rounded-full bg-ink" aria-hidden />
                Runs locally in a minute — see the README to connect Supabase
              </p>
            )}
          </div>

          {/* Sample pass card */}
          <div className="rounded-[28px] border border-line p-6 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <span className="tag">Sample pass</span>
              <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-muted">
                <TicketIcon className="size-3.5" aria-hidden />
                Bus
              </span>
            </div>

            <p className="mt-7 text-xl leading-snug font-medium">Bus seat, KTR to Koyambedu</p>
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

      <div className="shell space-y-16 pt-12">
        {deleted && (
          <p className="notice-success" role="status">
            Your account and all your listings are deleted. You can make a new account any time.
          </p>
        )}
        {!configured && <SetupNotice />}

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
        <section aria-labelledby="soon-heading">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 id="soon-heading" className="text-xl font-semibold tracking-tight sm:text-2xl">
                Leaving soon
              </h2>
              <p className="mt-1 text-sm text-muted">Boosted passes first, then whatever is closest.</p>
            </div>
            {listings.length > 0 && (
              <Link href="/browse" className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink">
                See all
                <ArrowRightIcon className="size-3.5" aria-hidden />
              </Link>
            )}
          </div>

          <div className="mt-5">
            {listings.length > 0 ? (
              <ListingsGrid listings={listings} every={5} />
            ) : (
              <EmptyState
                title="No live passes yet"
                description="Be the first to post one — a train seat you will not use, or a fest pass you cannot attend. It takes under a minute."
                action={{ href: "/dashboard/new", label: "Post the first pass" }}
              />
            )}
          </div>
        </section>

        <SponsorCard />

        {/* ----------------------------------------------------------- how it works */}
        <section aria-labelledby="how-heading">
          <h2 id="how-heading" className="text-xl font-semibold tracking-tight sm:text-2xl">
            How PassOn KTR works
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
                PassOn KTR never takes payment and never verifies a ticket. Before you pay anyone, read the{" "}
                <Link href="/safety" className="link">
                  safety tips
                </Link>{" "}
                — and remember that train tickets cannot be transferred informally.
              </p>
            </div>
          </div>
          <Link href="/safety" className="btn-primary min-h-10 shrink-0 px-5 text-[13px]">
            <CheckIcon className="size-4" aria-hidden />
            Read the rules
          </Link>
        </section>
      </div>
    </div>
  );
}
