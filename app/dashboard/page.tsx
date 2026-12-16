import Link from "next/link";
import { redirect } from "next/navigation";
import { CategoryIcon } from "@/components/category-icon";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";
import { DeleteAccount } from "@/components/delete-account";
import { EmptyState } from "@/components/empty-state";
import {
  CheckCircleIcon,
  CircleIcon,
  PencilIcon,
  PlusIcon,
  ShieldIcon,
  SparkIcon,
  TrashIcon,
} from "@/components/icons";
import { ProfileNameForm } from "@/components/profile-form";
import {
  deleteListingAction,
  markListingSoldAction,
  toggleBoostAction,
} from "@/lib/actions/listings";
import { CATEGORY_META, formatEventDate, formatPrice, isUpcoming } from "@/lib/format";
import { getMyListings, getMyProfile } from "@/lib/listings";
import { buildMetadata } from "@/lib/metadata";
import { getCurrentUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { MAX_LISTINGS_PER_DAY } from "@/lib/validation";

export const metadata = buildMetadata({
  title: "Your dashboard",
  description: "See your live passes, manage old listings and change your PassOn seller profile.",
  path: "/dashboard",
});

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
    <div className="shell max-w-3xl space-y-8 page-pad">
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold tracking-[-0.02em]">Your passes</h1>
          <p className="mt-1.5 truncate text-sm text-muted">{user.email}</p>
        </div>
        <Link
          href="/dashboard/new"
          aria-label="Post a pass"
          title="Post a pass"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-solid text-solid-ink transition active:scale-95"
        >
          <PlusIcon className="size-5" aria-hidden />
        </Link>
      </header>

      {updated && (
        <p className="notice-success" role="status">
          Listing updated.
        </p>
      )}

      {!isSupabaseConfigured() && (
        <p className="notice">
          Supabase is not connected yet, so saving is disabled. See the README for setup.
        </p>
      )}

      <section className="rounded-3xl border border-line p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-medium">Seller profile</h2>
            {profile?.is_verified ? (
              <span className="tag">
                <ShieldIcon className="size-3" aria-hidden /> Verified seller
              </span>
            ) : (
              <span className="tag">Not verified yet</span>
            )}
          </div>
          {profile?.is_admin && (
            <Link href="/admin" className="text-xs text-muted underline decoration-line underline-offset-4 hover:text-ink">
              Moderation queue
            </Link>
          )}
        </div>
        <ProfileNameForm currentName={profile?.display_name ?? ""} />
        <p className="hint">
          A verified badge is added by a moderator after a few successful handovers. It is not a guarantee —
          still check the ticket before paying.
        </p>

        <dl className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center">
          <div>
            <dt className="eyebrow">Live</dt>
            <dd className="mt-1 text-lg font-medium tabular-nums">{live.length}</dd>
          </div>
          <div>
            <dt className="eyebrow">Finished</dt>
            <dd className="mt-1 text-lg font-medium tabular-nums">{past.length}</dd>
          </div>
          <div>
            <dt className="eyebrow">Limit / day</dt>
            <dd className="mt-1 text-lg font-medium tabular-nums">{MAX_LISTINGS_PER_DAY}</dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="live-heading" className="space-y-3">
        <h2 id="live-heading" className="text-lg font-medium">
          Live listings
        </h2>

        {listings.length === 0 ? (
          <EmptyState
            title="Nothing posted yet"
            description="Pass on a seat you will not use — it takes under a minute, and someone is probably looking for it."
            action={{ href: "/dashboard/new", label: "Post your first pass" }}
          />
        ) : live.length === 0 ? (
          <p className="rounded-3xl border border-line p-5 text-sm text-muted">
            No live listings right now. Finished listings are below.
          </p>
        ) : (
          <ul className="divide-y divide-line rounded-3xl border border-line">
            {live.map((listing) => (
              <li key={listing.id} className="flex flex-wrap items-start gap-3 p-4 sm:p-5">
                <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full border border-line text-muted">
                  <CategoryIcon category={listing.category} className="size-4" />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] uppercase tracking-[0.14em] text-muted">
                      {CATEGORY_META[listing.category].label}
                    </span>
                    {listing.is_boosted && <span className="tag">Boosted</span>}
                  </div>
                  <Link
                    href={`/listings/${listing.id}`}
                    className="mt-1 block truncate text-sm font-medium hover:opacity-70"
                  >
                    {listing.title}
                  </Link>
                  <p className="truncate text-xs text-muted">{listing.route}</p>
                  <p className="mt-1 text-xs text-muted">
                    {formatEventDate(listing.event_at)} · {formatPrice(listing.price)}
                  </p>
                </div>

                <div className="flex w-full shrink-0 items-center justify-end gap-1 border-t border-line pt-2 sm:w-auto sm:border-0 sm:pt-0">
                  <form action={markListingSoldAction}>
                    <input type="hidden" name="id" value={listing.id} />
                    <button
                      type="submit"
                      className="icon-btn border-transparent"
                      aria-label={`Mark ${listing.title} as sold`}
                      title="Mark sold"
                    >
                      <CircleIcon className="size-5" />
                    </button>
                  </form>
                  <Link
                    href={`/dashboard/listings/${listing.id}/edit`}
                    className="icon-btn border-transparent"
                    aria-label={`Edit ${listing.title}`}
                    title="Edit"
                  >
                    <PencilIcon className="size-4" />
                  </Link>
                  <form action={toggleBoostAction}>
                    <input type="hidden" name="id" value={listing.id} />
                    <input type="hidden" name="boosted" value={listing.is_boosted ? "false" : "true"} />
                    <button
                      type="submit"
                      className={`icon-btn border-transparent ${listing.is_boosted ? "text-ink" : ""}`}
                      aria-label={listing.is_boosted ? "Remove boost" : "Boost this listing"}
                      title={listing.is_boosted ? "Remove boost" : "Boost"}
                    >
                      <SparkIcon className="size-4" />
                    </button>
                  </form>
                  <form action={deleteListingAction}>
                    <input type="hidden" name="id" value={listing.id} />
                    <ConfirmSubmitButton
                      message="Delete this listing? This cannot be undone."
                      className="icon-btn border-transparent"
                      ariaLabel={`Delete ${listing.title}`}
                    >
                      <TrashIcon className="size-4" />
                    </ConfirmSubmitButton>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {past.length > 0 && (
        <section aria-labelledby="past-heading" className="space-y-3">
          <h2 id="past-heading" className="text-lg font-medium">
            Sold or expired
          </h2>
          <ul className="divide-y divide-line rounded-3xl border border-line">
            {past.map((listing) => (
              <li key={listing.id} className="flex items-center justify-between gap-3 p-4 sm:p-5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full border border-line text-muted">
                    <CheckCircleIcon className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <Link href={`/listings/${listing.id}`} className="block truncate text-sm hover:opacity-70">
                      {listing.title}
                    </Link>
                    <p className="text-xs text-muted">
                      {listing.status === "sold"
                        ? "Marked sold"
                        : listing.status === "hidden"
                          ? "Hidden by a moderator"
                          : "Expired"}{" "}
                      ·{" "}
                      {formatEventDate(listing.event_at)}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <span className="tag">
                    {listing.status === "sold" ? "Sold" : listing.status === "hidden" ? "Hidden" : "Expired"}
                  </span>
                  <form action={deleteListingAction}>
                    <input type="hidden" name="id" value={listing.id} />
                    <ConfirmSubmitButton
                      message="Delete this listing permanently?"
                      className="icon-btn border-transparent"
                      ariaLabel={`Delete ${listing.title}`}
                    >
                      <TrashIcon className="size-4" />
                    </ConfirmSubmitButton>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <DeleteAccount />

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
