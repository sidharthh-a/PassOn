import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The rules for using PassOn KTR, including what the platform does and does not do.",
};

const UPDATED = "8 December 2026";

export default function TermsPage() {
  return (
    <div className="shell max-w-3xl space-y-6 py-10 pb-16 legal">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand">Terms</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-ink">Terms of use</h1>
        <p className="mt-2 text-sm text-muted">Last updated: {UPDATED}</p>
      </header>

      <div className="rounded-2xl border border-brand/25 bg-brand-soft/70 p-4 text-sm leading-relaxed">
        <p className="mt-0">
          <strong>Read this first:</strong> PassOn KTR is only a noticeboard that connects people. We do not
          sell, issue, verify or guarantee any ticket. Every deal is directly between the people involved, and
          the risk is theirs.
        </p>
      </div>

      <section>
        <h2>1. What PassOn KTR is</h2>
        <p>
          PassOn KTR lets people around Kattankulathur, Chennai post information about a spare train, bus,
          movie or event ticket, and lets other people view that information and contact the poster on
          WhatsApp.
        </p>
        <p>
          We do not take part in the transaction. We do not process payments, hold money in escrow, issue
          refunds, or act as an agent for either side.
        </p>
      </section>

      <section>
        <h2>2. We do not verify tickets or sellers</h2>
        <p>
          Every listing is written by a user. We do not check bookings, PNRs, seat numbers, ticket
          screenshots, identity or ownership. A “verified seller” badge only means a moderator decided that
          the account looked reliable; it is not a guarantee, an endorsement, or insurance.
        </p>
        <p>
          Before paying anyone, see the ticket, confirm the details, and read our{" "}
          <Link href="/safety" className="link">
            safety tips
          </Link>
          .
        </p>
      </section>

      <section>
        <h2>3. Train tickets in particular</h2>
        <p>
          Indian Railways tickets are issued in the name of a passenger and are non-transferable.{" "}
          <strong>Train tickets cannot be resold, and there is no legitimate informal name change.</strong> Do
          not post a train ticket for resale unless you are able to travel with the buyer, or the transfer is
          done strictly through IRCTC's official rules and the railway's own procedures.
        </p>
        <p>
          PassOn KTR does not help with, arrange, or endorse any informal name change on a train ticket, and
          such listings may be removed.
        </p>
      </section>

      <section>
        <h2>4. Your responsibilities</h2>
        <ul>
          <li>You must be at least 18, or have a guardian's consent, to post or buy.</li>
          <li>Only list tickets you actually hold and are entitled to pass on.</li>
          <li>Describe the ticket honestly: date, time, route or venue, and price.</li>
          <li>Do not post other people's personal data, full PNRs, ID numbers or ticket images publicly.</li>
          <li>Do not use the platform for anything illegal, for harassment, or for commercial scalping.</li>
          <li>Follow the rules of the railway, bus operator, cinema or event organiser.</li>
        </ul>
      </section>

      <section>
        <h2>5. Posting limits and moderation</h2>
        <p>
          One account may create up to five new listings in any 24-hour period. We may remove listings, suspend
          accounts, or hide content that is abusive, misleading, spammy, or against these terms, with or
          without notice.
        </p>
        <p>
          Listings are hidden automatically after the travel or show time. The seller can also mark a listing
          sold or delete it.
        </p>
      </section>

      <section>
        <h2>6. Payments and disputes</h2>
        <p>
          All payments happen outside PassOn KTR. We cannot refund, reverse, or mediate. If someone cheats
          you, report the listing and contact your bank or UPI app immediately; for cyber fraud in India you
          can call the national helpline on 1930.
        </p>
      </section>

      <section>
        <h2>7. Sponsored slots</h2>
        <p>
          Some spaces are reserved for local business sponsors. Sponsorship is clearly labelled and does not
          influence rankings, moderation decisions, or which listings appear in the feed.
        </p>
      </section>

      <section>
        <h2>8. Limits of liability</h2>
        <p>
          PassOn KTR is provided “as is”. To the extent the law allows, we are not liable for any loss,
          damage, missed travel, denied entry, or dispute arising from a listing or an interaction between
          users. Nothing here limits rights you may have under applicable consumer law.
        </p>
      </section>

      <section>
        <h2>9. Changes</h2>
        <p>
          We may update these terms as the platform changes. The date at the top shows the current version;
          continuing to use PassOn KTR after a change means you accept the updated terms.
        </p>
        <p>
          Questions about these terms:{" "}
          <a href="mailto:hello@passonktr.in" className="link">
            hello@passonktr.in
          </a>
          .
        </p>
      </section>
    </div>
  );
}
