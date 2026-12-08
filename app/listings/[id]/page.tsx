import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContactSellerButton } from "@/components/contact-seller-button";
import { ReportButton } from "@/components/report-button";
import { ClockIcon, PencilIcon, ShieldIcon, SparkIcon, TicketIcon } from "@/components/icons";
import { CATEGORY_META, formatEventDate, formatPostedAgo, formatPrice, isUpcoming } from "@/lib/format";
import { getListingById } from "@/lib/listings";
import { getCurrentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const listing = await getListingById(id);
  if (!listing) return { title: "Listing not found" };
  return {
    title: `${listing.title} — ${formatPrice(listing.price)}`,
    description: `${CATEGORY_META[listing.category].label} pass · ${listing.route} · ${formatEventDate(listing.event_at)}`,
  };
}

export default async function ListingPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { created } = await searchParams;
  const [listing, user] = await Promise.all([getListingById(id), getCurrentUser()]);

  if (!listing) notFound();

  const meta = CATEGORY_META[listing.category];
  const isOwner = user?.id === listing.seller_id;
  const upcoming = isUpcoming(listing.event_at);
  const sold = listing.status === "sold";
  const unavailable = sold || !upcoming;

  return (
    <div className="shell max-w-3xl space-y-5 py-8 pb-16">
      <Link href="/browse" className="btn-ghost -ml-2 text-xs">
        ← Back to browse
      </Link>

      {created && isOwner && (
        <p className="rounded-xl border border-brand/25 bg-brand-soft/70 p-3 text-sm" role="status">
          Your pass is live. Share the link with friends or wait for a buyer to contact you.
        </p>
      )}

      {isOwner && (
        <p className="rounded-xl border border-accent/40 bg-accent-soft p-3 text-sm">
          This is your listing.{" "}
          <Link href={`/dashboard/listings/${listing.id}/edit`} className="link">
            Edit it
          </Link>{" "}
          or{" "}
          <Link href="/dashboard" className="link">
            manage all your passes
          </Link>
          .
        </p>
      )}

      {unavailable && !isOwner && (
        <p className="rounded-xl border border-line bg-surface-2 p-3 text-sm text-muted" role="status">
          This pass is no longer available.
        </p>
      )}

      <article className="card overflow-hidden">
        <div className="space-y-5 p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge bg-surface-2 text-muted">
              <span aria-hidden>{meta.emoji}</span> {meta.label}
            </span>
            {listing.is_boosted && (
              <span className="badge bg-accent-soft text-accent">
                <SparkIcon className="size-3" aria-hidden /> Boosted
              </span>
            )}
            {sold && <span className="badge bg-danger-soft text-danger">Sold</span>}
            {!sold && !upcoming && <span className="badge bg-surface-2 text-muted">Expired</span>}
          </div>

          <div>
            <h1 className="text-2xl font-black leading-tight tracking-tight sm:text-3xl">{listing.title}</h1>
            <p className="mt-2 text-[15px] text-muted">{listing.route}</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-line bg-surface-2/60 p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                {listing.category === "movie" || listing.category === "event" ? "Show time" : "Departs"}
              </p>
              <p className="mt-1 text-sm font-semibold">{formatEventDate(listing.event_at)}</p>
            </div>
            <div className="rounded-xl border border-line bg-surface-2/60 p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">Asking price</p>
              <p className="mt-1 text-sm font-semibold text-brand">{formatPrice(listing.price)}</p>
            </div>
            <div className="rounded-xl border border-line bg-surface-2/60 p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">Posted</p>
              <p className="mt-1 text-sm font-semibold">{formatPostedAgo(listing.created_at)}</p>
            </div>
          </div>

          {listing.note && (
            <div>
              <h2 className="text-sm font-semibold">Seller’s note</h2>
              <p className="mt-1.5 whitespace-pre-line text-[15px] leading-relaxed text-muted">
                {listing.note}
              </p>
            </div>
          )}

          <div className="flex items-center gap-3 border-t border-line pt-4">
            <span className="grid size-10 place-items-center rounded-full bg-brand-soft text-sm font-bold text-brand">
              {(listing.seller?.display_name ?? "S").slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                {listing.seller?.display_name ?? "Student seller"}
                {listing.seller?.is_verified && (
                  <span className="badge bg-brand-soft text-brand">
                    <ShieldIcon className="size-3" aria-hidden /> Verified
                  </span>
                )}
              </p>
              <p className="text-xs text-muted">Phone number stays hidden until you tap contact.</p>
            </div>
          </div>
        </div>

        <div className="space-y-3 border-t border-line bg-surface-2/40 p-5 sm:p-7">
          {isOwner ? (
            <Link href={`/dashboard/listings/${listing.id}/edit`} className="btn-secondary w-full">
              <PencilIcon className="size-4" aria-hidden />
              Edit this listing
            </Link>
          ) : (
            <ContactSellerButton
              listingId={listing.id}
              signedIn={Boolean(user)}
              disabled={unavailable}
              disabledReason={sold ? "This pass has been marked sold." : "This pass has expired."}
            />
          )}
          <ReportButton listingId={listing.id} signedIn={Boolean(user)} />
        </div>
      </article>

      <section className="card space-y-3 p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <ShieldIcon className="size-4 text-brand" aria-hidden />
          Before you pay
        </h2>
        <ul className="space-y-2 text-sm leading-relaxed text-muted">
          {[
            "Meet at a busy spot on or near campus — the KTR station, the main gate, a known cafe.",
            "Ask for a screenshot of the ticket and confirm the date, seat and name on it.",
            "Do not pay the full amount in advance to someone you do not know.",
            "Train tickets cannot be officially transferred. Never agree to an informal name change.",
          ].map((tip) => (
            <li key={tip} className="flex gap-2">
              <ClockIcon className="mt-0.5 size-4 shrink-0 text-brand/70" aria-hidden />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
        <Link href="/safety" className="link text-sm">
          Read all safety tips
        </Link>
      </section>

      <div className="flex items-center justify-center gap-2 py-2 text-xs text-muted">
        <TicketIcon className="size-4" aria-hidden />
        PassOn KTR only connects people. It does not sell or verify tickets.
      </div>
    </div>
  );
}
