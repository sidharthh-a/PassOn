import Link from "next/link";
import { ArrowRightIcon, CheckIcon, ShieldIcon, SparkIcon, TicketIcon } from "@/components/icons";
import { ListingsGrid } from "@/components/listings-grid";
import { SafetyBanner } from "@/components/safety-banner";
import { SetupNotice } from "@/components/setup-notice";
import { SponsorCard } from "@/components/sponsor-card";
import { CATEGORY_META, formatEventDate, formatPrice } from "@/lib/format";
import { getFeed } from "@/lib/listings";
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

export default async function HomePage() {
  const { listings, configured } = await getFeed({ limit: 6 });
  const featured = listings.find((listing) => listing.is_boosted) ?? listings[0];
  const liveCount = listings.length;

  // The hero shows the top live pass, or a sample stub before anything is posted.
  const ticket = featured
    ? {
        label: CATEGORY_META[featured.category].label,
        title: featured.title,
        route: featured.route,
        when: formatEventDate(featured.event_at),
        price: formatPrice(featured.price),
      }
    : {
        label: "Sample pass",
        title: "Two sleeper seats, KTR to Egmore",
        route: "Kattankulathur (KTR) → Egmore",
        when: "Tomorrow · 9:20 pm",
        price: "₹240",
      };

  return (
    <div className="space-y-12 pb-16">
      {/* ---------------------------------------------------------------- hero */}
      <section className="relative overflow-hidden border-b border-line bg-surface-2/50">
        <div className="shell grid gap-10 py-12 md:grid-cols-[1.15fr_0.85fr] md:items-center md:py-16">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-muted">
              <span className="size-1.5 rounded-full bg-brand" aria-hidden />
              Around Kattankulathur, Chennai
            </p>
            <h1 className="mt-4 text-[2.1rem] leading-[1.08] font-black tracking-tight sm:text-5xl">
              Your spare ticket
              <br />
              deserves a <span className="text-brand">second trip.</span>
            </h1>
            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-muted sm:text-base">
              Train seats, bus seats, movie shows and fest passes that would otherwise go waste — passed
              on between students around KTR. No middlemen, no booking fees.
            </p>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <Link href="/browse" className="btn-primary min-h-12 text-[15px]">
                Browse passes
                <ArrowRightIcon className="size-4" aria-hidden />
              </Link>
              <Link href="/dashboard/new" className="btn-secondary min-h-12 text-[15px]">
                <TicketIcon className="size-4" aria-hidden />
                Post a pass
              </Link>
            </div>
            <p className="mt-4 text-xs text-muted">
              {configured
                ? `${liveCount} pass${liveCount === 1 ? "" : "es"} live right now`
                : "Runs locally in a minute — see the README to connect Supabase"}
            </p>
          </div>

          {/* A sample ticket stub, drawn in CSS so it stays crisp and light. */}
          <div className="relative">
            <div className="absolute -inset-3 rounded-[2rem] bg-brand/10 blur-2xl" aria-hidden />
            <div className="card relative overflow-hidden p-0">
              <div className="flex items-center justify-between border-b border-dashed border-line px-5 py-3">
                <span className="badge bg-brand-soft text-brand">
                  <SparkIcon className="size-3" aria-hidden />
                  {ticket.label}
                </span>
                <span className="text-xs text-muted">PassOn KTR</span>
              </div>
              <div className="px-5 py-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Passing on</p>
                <p className="mt-1 text-lg font-bold leading-snug">{ticket.title}</p>
                <p className="mt-1 text-sm text-muted">{ticket.route}</p>
                <div className="mt-4 flex items-end justify-between gap-3 border-t border-line pt-3">
                  <div>
                    <p className="eyebrow">Departs</p>
                    <p className="text-sm font-medium">{ticket.when}</p>
                  </div>
                  <div className="text-right">
                    <p className="eyebrow">Asking</p>
                    <p className="text-xl font-black text-brand">{ticket.price}</p>
                  </div>
                </div>
              </div>
              <div className="relative flex items-center gap-2 border-t border-dashed border-line bg-surface-2/60 px-5 py-3 text-xs text-muted">
                <ShieldIcon className="size-4 text-brand" aria-hidden />
                WhatsApp shared only with signed-in buyers
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="shell space-y-12">
        {!configured && <SetupNotice />}

        {/* ------------------------------------------------------------- categories */}
        <section aria-labelledby="categories-heading">
          <div className="flex items-end justify-between gap-3">
            <h2 id="categories-heading" className="text-xl font-bold sm:text-2xl">
              What are you passing on?
            </h2>
            <Link href="/browse" className="btn-ghost text-xs">
              All passes
            </Link>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORIES.map((category) => (
              <Link
                key={category}
                href={`/browse?category=${category}`}
                className="card card-hover flex flex-col gap-2 p-4"
              >
                <span className="text-2xl" aria-hidden>
                  {CATEGORY_META[category].emoji}
                </span>
                <span className="font-semibold">{CATEGORY_META[category].label}</span>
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
              <h2 id="soon-heading" className="text-xl font-bold sm:text-2xl">
                Leaving soon
              </h2>
              <p className="mt-1 text-sm text-muted">Boosted passes first, then whatever is closest.</p>
            </div>
            <Link href="/browse" className="btn-ghost text-xs">
              See all
              <ArrowRightIcon className="size-4" aria-hidden />
            </Link>
          </div>

          <div className="mt-4">
            {listings.length > 0 ? (
              <ListingsGrid listings={listings} every={5} />
            ) : (
              <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center">
                <span className="grid size-12 place-items-center rounded-full bg-brand-soft text-brand">
                  <TicketIcon className="size-6" aria-hidden />
                </span>
                <h3 className="font-semibold">No live passes yet</h3>
                <p className="max-w-sm text-sm text-muted">
                  Be the first to post one — a train seat you will not use, or a fest pass you cannot
                  attend. It takes under a minute.
                </p>
                <Link href="/dashboard/new" className="btn-primary mt-1">
                  Post the first pass
                </Link>
              </div>
            )}
          </div>
        </section>

        <SponsorCard />

        {/* ----------------------------------------------------------- how it works */}
        <section aria-labelledby="how-heading">
          <h2 id="how-heading" className="text-xl font-bold sm:text-2xl">
            How PassOn KTR works
          </h2>
          <ol className="mt-4 grid gap-3 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="card p-5">
                <span className="grid size-8 place-items-center rounded-full bg-brand-soft text-sm font-bold text-brand">
                  {index + 1}
                </span>
                <h3 className="mt-3 font-semibold">{step.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="card flex flex-col items-start gap-4 bg-surface-2/50 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <ShieldIcon className="mt-0.5 size-6 shrink-0 text-brand" aria-hidden />
            <div>
              <h2 className="font-semibold">We connect, we do not sell</h2>
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">
                PassOn KTR never takes payment and never verifies a ticket. Before you pay anyone, read the{" "}
                <Link href="/safety" className="link">
                  safety tips
                </Link>{" "}
                — and remember that train tickets cannot be transferred informally.
              </p>
            </div>
          </div>
          <Link href="/safety" className="btn-secondary shrink-0">
            <CheckIcon className="size-4" aria-hidden />
            Read the rules
          </Link>
        </section>
      </div>
    </div>
  );
}
