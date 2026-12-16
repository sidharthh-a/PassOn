import Link from "next/link";
import { CheckIcon, ShieldIcon } from "@/components/icons";
import { buildMetadata } from "@/lib/metadata";
import type { Category } from "@/lib/types";

export const metadata = buildMetadata({
  title: "Safety tips",
  description: "How to buy and sell spare train, bus, movie and event tickets without getting scammed.",
  path: "/safety",
});

// Pure static page: no Supabase, no auth, no cookies. The build fails if that changes.
export const dynamic = "error";

const RULES = [
  {
    title: "Meet somewhere public",
    body: "A busy cafe, a station entrance, a public library. Never hand over money in a hostel room or a car park.",
  },
  {
    title: "See the ticket first",
    body: "Ask for a screenshot or the live booking before you pay. Match the date, time, seat and passenger name.",
  },
  {
    title: "Never pay the full amount in advance",
    body: "Pay in person after checking. For larger amounts, split it — part on handover, or use a UPI request you can dispute.",
  },
  {
    title: "Keep the conversation on WhatsApp",
    body: "It gives you a record. If someone insists on moving to another app or asks for gift cards, walk away.",
  },
  {
    title: "Tell someone where you are going",
    body: "A friend, a roommate, whoever. Share the listing link with them before you meet.",
  },
  {
    title: "Report anything that feels off",
    body: "Every listing has a report link. Moderators review reports and can remove listings and sellers.",
  },
];

const CATEGORY_NOTES: Record<Category, string> = {
  train:
    "Train tickets are tied to a passenger name and cannot be resold or informally name-changed. Only offer a seat if you can genuinely travel with the buyer or complete the change through IRCTC's official rules.",
  bus: "Private bus tickets can sometimes be transferred by contacting the operator. Check with the bus company before you promise anything.",
  movie:
    "Most cinemas allow entry with a transferred QR code but may ask for ID. Send the screenshot only after payment.",
  event:
    "College fests often check ID against the pass. Confirm the organiser's transfer rules before you buy a fest pass.",
};

export default function SafetyPage() {
  return (
    <div className="shell max-w-3xl space-y-10 page-pad">
      <header>
        <p className="eyebrow">Safety</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
          Pass it on without getting burned
        </h1>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">
          PassOn is a noticeboard. We do not hold money, check tickets, or stand between you and the other
          person. These rules are short on purpose — read them once before your first deal.
        </p>
      </header>

      <div className="flex items-start gap-3 rounded-3xl border border-line p-4">
        <ShieldIcon className="mt-0.5 size-5 shrink-0 text-muted" aria-hidden />
        <p className="text-sm leading-relaxed">
          <strong className="font-medium">The one rule:</strong> never send money to someone you have not met,
          for a ticket you have not seen.
        </p>
      </div>

      <section aria-labelledby="rules-heading">
        <h2 id="rules-heading" className="text-lg font-medium">
          Six habits that prevent almost every scam
        </h2>
        <ul className="mt-4 divide-y divide-line rounded-3xl border border-line">
          {RULES.map((rule) => (
            <li key={rule.title} className="flex gap-3 p-4">
              <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border border-line text-muted">
                <CheckIcon className="size-3.5" aria-hidden />
              </span>
              <div>
                <h3 className="text-sm font-medium">{rule.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{rule.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="category-heading">
        <h2 id="category-heading" className="text-lg font-medium">
          By ticket type
        </h2>
        <div className="mt-4 divide-y divide-line rounded-3xl border border-line">
          {(Object.keys(CATEGORY_NOTES) as Category[]).map((category) => (
            <div key={category} className="p-4">
              <h3 className="text-sm font-medium capitalize">
                {category === "event" ? "Event / fest pass" : category}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{CATEGORY_NOTES[category]}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3 rounded-3xl bg-surface p-6">
        <h2 className="text-lg font-medium">If something goes wrong</h2>
        <p className="text-sm leading-relaxed text-muted">
          Report the listing from its page — moderators see every report. If money was lost, contact your bank
          or UPI app immediately and file a complaint with the cyber crime helpline (1930). PassOn cannot
          recover payments, but we can remove a seller from the board.
        </p>
        <p className="text-sm text-muted">
          Prices are set by students, not by us. A listing on PassOn is not a{" "}
          <Link href="/terms" className="link">
            guarantee of anything
          </Link>
          .
        </p>
      </section>

      <div>
        <Link href="/browse" className="btn-primary">
          Back to browsing
        </Link>
      </div>
    </div>
  );
}
