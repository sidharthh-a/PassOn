import Link from "next/link";
import { ArrowRightIcon, ShieldIcon, TicketIcon } from "@/components/icons";
import { buildMetadata } from "@/lib/metadata";

export const metadata = buildMetadata({
  title: "About",
  description: "Why PassOn exists and how the noticeboard works for students.",
  path: "/about",
});

// Pure static page: no Supabase, no auth, no cookies. The build fails if that changes.
export const dynamic = "error";

export default function AboutPage() {
  return (
    <div className="shell max-w-3xl space-y-10 page-pad legal">
      <header>
        <p className="eyebrow">About</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-4xl">
          A noticeboard for students to pass on spare tickets
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed">
          Every weekend, someone has a train seat they will not use, a bus ticket for the wrong time, or a
          fest pass for a day they now have a lab. Meanwhile someone else is refreshing a booking page.
          PassOn is just the board where those two people find each other.
        </p>
      </header>

      <section className="space-y-3">
        <h2>What we do</h2>
        <p>
          We let students post a spare pass in under a minute: what it is, where and when, what they want for
          it. Buyers browse by category, place and date. When they find something, they tap one button and a
          WhatsApp chat opens with a ready-made message.
        </p>
        <p>
          That is the whole product. We do not take bookings, hold payments, print tickets, or collect a
          commission.
        </p>
      </section>

      <section className="space-y-3">
        <h2>What we deliberately do not do</h2>
        <ul>
          <li>
            <strong>We do not verify tickets.</strong> There is no way for us to check a booking, and pretending
            otherwise would be worse than saying it plainly.
          </li>
          <li>
            <strong>We do not show phone numbers.</strong> Numbers are released one at a time to signed-in
            buyers who ask for them.
          </li>
          <li>
            <strong>We do not run ads or trackers.</strong> No ad networks, no pixels, no third-party
            scripts.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2>Keeping it useful</h2>
        <p>
          Listings disappear automatically once the train leaves or the show starts, so the board never fills
          up with dead links. Sellers can mark something sold, edit it, or delete it. Anyone can report a
          listing, and moderators can remove listings and mark reliable sellers as verified.
        </p>
        <p>
          Posting is rate limited to five new listings per day per account. That keeps the feed human-sized and
          stops anyone from flooding it.
        </p>
      </section>

      <section className="space-y-3">
        <h2>Get in touch</h2>
        <p>
          Feedback, a bug, or a listing that should not be up?{" "}
          <a href="mailto:sidharth.a3721@gmail.com" className="link">
            Email us
          </a>
          . For anything urgent, use the report button on the listing — it reaches the moderation queue
          faster.
        </p>
      </section>

      <div className="flex flex-wrap gap-2.5">
        <Link href="/browse" className="btn-primary">
          <TicketIcon className="size-4" aria-hidden />
          Browse passes
          <ArrowRightIcon className="size-4" aria-hidden />
        </Link>
        <Link href="/safety" className="btn-secondary">
          <ShieldIcon className="size-4" aria-hidden />
          Safety tips
        </Link>
      </div>
    </div>
  );
}
