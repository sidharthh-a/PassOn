import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";
import { EmptyState } from "@/components/empty-state";
import { PencilIcon, PlusIcon, ShieldIcon, SparkIcon, TrashIcon } from "@/components/icons";
import { ProfileNameForm } from "@/components/profile-form";
import {
  deleteListingAction,
  markListingSoldAction,
  toggleBoostAction,
} from "@/lib/actions/listings";
import { CATEGORY_META, formatEventDate, formatPrice, isUpcoming } from "@/lib/format";
import { getMyListings, getMyProfile } from "@/lib/listings";
import { getCurrentUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Your dashboard",
};

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ updated?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard");

  const [{ updated }, profile, listings] = await Promise.all([
    searchParams,
    getMyProfile(),
    getMyListings(),
  ]);

  const live = listings.filter((listing) => listing.status === "active" && isUpcoming(listing.event_at));
  const past = listings.filter((listing) => listing.status !== "active" || !isUpcoming(listing.event_at));

  return (
    <div className="shell max-w-4xl space-y-6 py-8 pb-16">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight sm:text-3xl">Your passes</h1>
          <p className="mt-1 text-sm text-muted">{user.email}</p>
        </div>
        <Link href="/dashboard/new" className="btn-primary">
          <PlusIcon className="size-4" aria-hidden />
          Post a pass
        </Link>
      </header>

      {updated && (
        <p className="rounded-xl border border-brand/25 bg-brand-soft/70 p-3 text-sm" role="status">
          Listing updated.
        </p>
      )}

      {!isSupabaseConfigured() && (
        <p className="rounded-xl border border-accent/40 bg-accent-soft p-3 text-sm">
          Supabase is not connected yet, so saving is disabled. See the README for setup.
        </p>
      )}

      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="font-semibold">Seller profile</h2>
            {profile?.is_verified ? (
              <span className="badge bg-brand-soft text-brand">
                <ShieldIcon className="size-3" aria-hidden /> Verified seller
              </span>
            ) : (
              <span className="badge bg-surface-2 text-muted">Not verified yet</span>
            )}
          </div>
          {profile?.is_admin && (
            <Link href="/admin" className="link text-sm">
              Moderation queue
            </Link>
          )}
        </div>
        <ProfileNameForm currentName={profile?.display_name ?? ""} />
        <p className="hint">
          A verified badge is added by a moderator after a few successful handovers. It is not a guarantee —
          still check the ticket before paying.
        </p>

        <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center">
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted">Live</dt>
            <dd className="text-lg font-bold">{live.length}</dd>
          </div>
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted">Finished</dt>
            <dd className="text-lg font-bold">{past.length}</dd>
          </div>
          <div>
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted">Limit / day</dt>
            <dd className="text-lg font-bold">5</dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="live-heading" className="space-y-3">
        <h2 id="live-heading" className="text-lg font-bold">
          Live listings
        </h2>
        {listings.length === 0 ? (
          <EmptyState
            title="Nothing posted yet"
            description="Pass on a seat you will not use — it takes under a minute and someone nearby is probably looking for it."
            action={{ href: "/dashboard/new", label: "Post your first pass" }}
          />
        ) : live.length === 0 ? (
          <p className="card p-4 text-sm text-muted">
            No live listings right now. Finished listings are below.
          </p>
        ) : (
          <ul className="space-y-3">
            {live.map((listing) => (
              <li key={listing.id} className="card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="badge bg-surface-2 text-muted">
                        {CATEGORY_META[listing.category].emoji} {CATEGORY_META[listing.category].label}
                      </span>
                      {listing.is_boosted && (
                        <span className="badge bg-accent-soft text-accent">
                          <SparkIcon className="size-3" aria-hidden /> Boosted
                        </span>
                      )}
                    </div>
                    <Link
                      href={`/listings/${listing.id}`}
                      className="mt-2 block truncate font-semibold hover:text-brand"
                    >
                      {listing.title}
                    </Link>
                    <p className="truncate text-sm text-muted">{listing.route}</p>
                    <p className="mt-1 text-xs text-muted">
                      {formatEventDate(listing.event_at)} · {formatPrice(listing.price)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/dashboard/listings/${listing.id}/edit`}
                      className="btn-secondary min-h-10 px-3 text-xs"
                    >
                      <PencilIcon className="size-4" aria-hidden />
                      Edit
                    </Link>
                    <form action={toggleBoostAction}>
                      <input type="hidden" name="id" value={listing.id} />
                      <input type="hidden" name="boosted" value={listing.is_boosted ? "false" : "true"} />
                      <button type="submit" className="btn-secondary min-h-10 px-3 text-xs">
                        <SparkIcon className="size-4" aria-hidden />
                        {listing.is_boosted ? "Remove boost" : "Boost"}
                      </button>
                    </form>
                    <form action={markListingSoldAction}>
                      <input type="hidden" name="id" value={listing.id} />
                      <button type="submit" className="btn-secondary min-h-10 px-3 text-xs">
                        Mark sold
                      </button>
                    </form>
                    <form action={deleteListingAction}>
                      <input type="hidden" name="id" value={listing.id} />
                      <ConfirmSubmitButton
                        message="Delete this listing? This cannot be undone."
                        className="btn-danger min-h-10 px-3 text-xs"
                        ariaLabel={`Delete ${listing.title}`}
                      >
                        <TrashIcon className="size-4" aria-hidden />
                        Delete
                      </ConfirmSubmitButton>
                    </form>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {past.length > 0 && (
        <section aria-labelledby="past-heading" className="space-y-3">
          <h2 id="past-heading" className="text-lg font-bold">
            Sold or expired
          </h2>
          <ul className="space-y-2">
            {past.map((listing) => (
              <li
                key={listing.id}
                className="card flex flex-wrap items-center justify-between gap-3 p-4 opacity-80"
              >
                <div className="min-w-0">
                  <Link href={`/listings/${listing.id}`} className="block truncate font-medium">
                    {listing.title}
                  </Link>
                  <p className="text-xs text-muted">
                    {listing.status === "sold" ? "Marked sold" : "Expired"} ·{" "}
                    {formatEventDate(listing.event_at)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="badge bg-surface-2 text-muted">
                    {listing.status === "sold" ? "Sold" : "Expired"}
                  </span>
                  <form action={deleteListingAction}>
                    <input type="hidden" name="id" value={listing.id} />
                    <ConfirmSubmitButton
                      message="Delete this listing permanently?"
                      className="btn-ghost text-xs"
                      ariaLabel={`Delete ${listing.title}`}
                    >
                      <TrashIcon className="size-4" aria-hidden />
                    </ConfirmSubmitButton>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-center text-xs text-muted">
        Need a pass instead?{" "}
        <Link href="/browse" className="link">
          Browse the board
        </Link>
        .
      </p>
    </div>
  );
}
