import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CategoryIcon } from "@/components/category-icon";
import { ContactSellerButton } from "@/components/contact-seller-button";
import { ReportButton } from "@/components/report-button";
import { ArrowLeftIcon, CheckIcon, PencilIcon, ShieldIcon, TicketIcon } from "@/components/icons";
import { BOOST_ENABLED } from "@/lib/config";
import { CATEGORY_META, formatEventDate, formatPostedAgo, formatPrice, isUpcoming } from "@/lib/format";
import { getListingById } from "@/lib/listings";
import { buildMetadata } from "@/lib/metadata";
import { getCurrentUser } from "@/lib/supabase/server";
import type { Listing } from "@/lib/types";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const listing = await getListingById(id);
  if (!listing) {
    return buildMetadata({
      title: "Listing not found",
      description: "This pass is no longer on the board.",
      path: `/listings/${id}`,
    });
  }

  // Public listing fields only: category, route or venue, date and price.
  const description = `${CATEGORY_META[listing.category].label} pass · ${listing.route} · ${formatEventDate(listing.event_at)} · ${formatPrice(listing.price)}`;

  return buildMetadata({
    title: listing.title,
    socialTitle: listing.title,
    description,
    path: `/listings/${listing.id}`,
    type: "article",
    publishedTime: listing.created_at,
    image: {
      url: `/listings/${listing.id}/opengraph-image`,
      width: 1200,
      height: 630,
      alt: "A spare pass on PassOn",
    },
  });
}

/**
 * Signed-in state blocks only this small part. It streams in after the listing
 * itself, so the page shell does not wait for an auth round trip.
 */
async function ListingActions({ listing, unavailable }: { listing: Listing; unavailable: boolean }) {
  const user = await getCurrentUser();
  const isOwner = user?.id === listing.seller_id;
  const sold = listing.status === "sold";

  return (
    <>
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
    </>
  );
}

function ListingActionsFallback() {
  return (
    <div aria-hidden>
      <div className="skeleton h-12 w-full" />
      <div className="mx-auto mt-3 h-3 w-56 rounded-full bg-line" />
    </div>
  );
}

async function ListingNotices({
  listing,
  searchParams,
}: {
  listing: Listing;
  searchParams: Props["searchParams"];
}) {
  const [user, { created }] = await Promise.all([getCurrentUser(), searchParams]);
  const isOwner = user?.id === listing.seller_id;
  const upcoming = isUpcoming(listing.event_at);
  const sold = listing.status === "sold";
  const unavailable = sold || !upcoming;

  return (
    <>
      {created && isOwner && (
        <p className="notice-success" role="status">
          Your pass is live. Share the link with friends or wait for a buyer to contact you.
        </p>
      )}
      {isOwner && (
        <p className="notice">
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
        <p className="rounded-2xl border border-line p-3 text-sm text-muted" role="status">
          This pass is no longer available.
        </p>
      )}
    </>
  );
}

export default async function ListingPage({ params, searchParams }: Props) {
  const { id } = await params;
  const listing = await getListingById(id);
  if (!listing) notFound();

  const meta = CATEGORY_META[listing.category];
  const upcoming = isUpcoming(listing.event_at);
  const sold = listing.status === "sold";
  const unavailable = sold || !upcoming;

  return (
    <div className="shell max-w-2xl space-y-5 page-pad">
      <Link href="/browse" className="inline-flex min-h-11 items-center gap-1.5 text-xs text-muted hover:text-ink">
        <ArrowLeftIcon className="size-3.5" aria-hidden />
        Back to browse
      </Link>

      <Suspense fallback={null}>
        <ListingNotices listing={listing} searchParams={searchParams} />
      </Suspense>

      <article className="overflow-hidden rounded-3xl border border-line">
        <div className="space-y-6 p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-muted">
              <CategoryIcon category={listing.category} className="size-3.5" />
              {meta.label}
            </span>
            {BOOST_ENABLED && listing.is_boosted && <span className="tag">Boosted</span>}
            {sold && <span className="tag">Sold</span>}
            {!sold && !upcoming && <span className="tag">Expired</span>}
          </div>

          <div>
            <h1 className="text-2xl leading-tight font-semibold tracking-[-0.02em] sm:text-3xl">
              {listing.title}
            </h1>
            <p className="mt-2 text-[15px] text-muted">{listing.route}</p>
          </div>

          <dl className="divide-y divide-line rounded-2xl border border-line">
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <dt className="eyebrow">
                {listing.category === "movie" || listing.category === "event" ? "Show time" : "Departs"}
              </dt>
              <dd className="text-sm font-medium">{formatEventDate(listing.event_at)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <dt className="eyebrow">Asking price</dt>
              <dd className="text-sm font-medium tabular-nums">{formatPrice(listing.price)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <dt className="eyebrow">Posted</dt>
              <dd className="text-sm font-medium">{formatPostedAgo(listing.created_at)}</dd>
            </div>
          </dl>

          {listing.note && (
            <div>
              <h2 className="text-sm font-medium">Seller’s note</h2>
              <p className="mt-1.5 text-[15px] leading-relaxed whitespace-pre-line text-muted">
                {listing.note}
              </p>
            </div>
          )}

          <div className="flex items-center gap-3 border-t border-line pt-4">
            <span className="grid size-10 place-items-center rounded-full bg-surface text-sm font-medium">
              {(listing.seller?.display_name ?? "S").slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-sm font-medium">
                {listing.seller?.display_name ?? "Student seller"}
                {listing.seller?.is_verified && (
                  <span className="tag">
                    <ShieldIcon className="size-3" aria-hidden /> Verified
                  </span>
                )}
              </p>
              <p className="text-xs text-muted">Phone number stays hidden until you tap contact.</p>
            </div>
          </div>
        </div>

        <div className="space-y-3 border-t border-line bg-surface/60 p-5 sm:p-7">
          <Suspense fallback={<ListingActionsFallback />}>
            <ListingActions listing={listing} unavailable={unavailable} />
          </Suspense>
        </div>
      </article>

      <section className="space-y-3 rounded-3xl border border-line p-5">
        <h2 className="flex items-center gap-2 text-sm font-medium">
          <ShieldIcon className="size-4 text-muted" aria-hidden /> Before you pay
        </h2>
        <ul className="space-y-2 text-sm leading-relaxed text-muted">
          {[
            "Meet at a busy public place — a cafe, a station entrance, a campus gate.",
            "Ask for a screenshot of the ticket and confirm the date, seat and name on it.",
            "Do not pay the full amount in advance to someone you do not know.",
            "Train tickets cannot be officially transferred. Never agree to an informal name change.",
          ].map((tip) => (
            <li key={tip} className="flex gap-2">
              <CheckIcon className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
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
        PassOn only connects people. It does not sell or verify tickets.
      </div>
    </div>
  );
}
