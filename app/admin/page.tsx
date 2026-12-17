import Link from "next/link";
import { redirect } from "next/navigation";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";
import { FlagIcon, ShieldIcon, TrashIcon } from "@/components/icons";
import {
  adminRemoveListingAction,
  adminResolveReportAction,
  adminSetListingStatusAction,
  setSellerVerifiedAction,
} from "@/lib/actions/admin";
import { BOOST_ENABLED } from "@/lib/config";
import { CATEGORY_META, formatEventDate, formatPostedAgo, formatPrice } from "@/lib/format";
import { getAdminListings, getAdminReports, getMyProfile } from "@/lib/listings";
import { buildMetadata } from "@/lib/metadata";
import { getCurrentUser } from "@/lib/supabase/server";
import { formatWhatsappForOwner } from "@/lib/validation";

export const metadata = buildMetadata({
  title: "Moderation",
  description: "Review reports, moderate listings and mark reliable sellers as verified.",
  path: "/admin",
});

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");

  const profile = await getMyProfile();

  if (!profile?.is_admin) {
    return (
      <div className="shell max-w-lg space-y-4 py-16">
        <div className="card p-6">
          <h1 className="text-xl font-bold">Moderators only</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Your account does not have moderator access. If you run PassOn, promote yourself once in the
            Supabase SQL editor:
          </p>
          <pre className="mt-3 overflow-x-auto rounded-xl bg-surface-2 p-3 text-xs">
            {`update public.profiles set is_admin = true\nwhere id = '${user.id}';`}
          </pre>
          <Link href="/dashboard" className="btn-secondary mt-4">
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  const [reports, listings] = await Promise.all([getAdminReports(), getAdminListings()]);
  const openReports = reports.filter((report) => report.status === "open");

  // One row per seller, derived from their listings.
  const sellerMap = new Map<
    string,
    { id: string; name: string | null; verified: boolean; whatsapp: string | null; count: number }
  >();
  for (const listing of listings) {
    const existing = sellerMap.get(listing.seller_id);
    if (existing) {
      existing.count += 1;
      existing.verified = existing.verified || listing.is_verified;
    } else {
      sellerMap.set(listing.seller_id, {
        id: listing.seller_id,
        name: listing.seller_name,
        verified: listing.is_verified,
        whatsapp: listing.seller_whatsapp,
        count: 1,
      });
    }
  }
  const sellers = [...sellerMap.values()];

  return (
    <div className="shell max-w-5xl space-y-8 page-pad">
      <header>
        <h1 className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">Moderation</h1>
        <p className="mt-1 text-sm text-muted">
          Review reports, remove listings that break the rules, and mark trusted sellers as verified.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Open reports", value: openReports.length },
          {
            label: "Live listings",
            value: listings.filter((listing) => listing.status === "active").length,
          },
          { label: "Sellers", value: sellers.length },
        ].map((stat) => (
          <div key={stat.label} className="card p-4">
            <p className="eyebrow">{stat.label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{stat.value}</p>
          </div>
        ))}
      </div>

      <section aria-labelledby="reports-heading" className="space-y-3">
        <h2 id="reports-heading" className="flex items-center gap-2 text-lg font-medium">
          <FlagIcon className="size-5 text-danger" aria-hidden />
          Reports
        </h2>
        {reports.length === 0 ? (
          <p className="card p-4 text-sm text-muted">No reports yet. That is a good sign.</p>
        ) : (
          <ul className="space-y-3">
            {reports.map((report) => (
              <li key={report.id} className="card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{report.reason}</p>
                    <p className="mt-0.5 text-sm text-muted">
                      {report.listing_title ?? "Listing removed"} ·{" "}
                      <span className="text-xs">{formatPostedAgo(report.created_at)}</span>
                    </p>
                    {report.details && <p className="mt-2 text-sm leading-relaxed text-muted">{report.details}</p>}
                  </div>
                  <span
                    className={`badge ${
                      report.status === "open"
                        ? "bg-danger-soft text-danger"
                        : report.status === "resolved"
                          ? "bg-brand-soft text-brand"
                          : "bg-surface-2 text-muted"
                    }`}
                  >
                    {report.status}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                  <Link href={`/listings/${report.listing_id}`} className="btn-ghost text-xs">
                    Open listing
                  </Link>
                  {report.status === "open" && (
                    <>
                      <form action={adminResolveReportAction}>
                        <input type="hidden" name="reportId" value={report.id} />
                        <input type="hidden" name="status" value="resolved" />
                        <button type="submit" className="btn-secondary px-3 text-xs">
                          Mark resolved
                        </button>
                      </form>
                      <form action={adminResolveReportAction}>
                        <input type="hidden" name="reportId" value={report.id} />
                        <input type="hidden" name="status" value="dismissed" />
                        <button type="submit" className="btn-ghost text-xs">
                          Dismiss
                        </button>
                      </form>
                    </>
                  )}
                  <form action={adminRemoveListingAction} className="ml-auto">
                    <input type="hidden" name="listingId" value={report.listing_id} />
                    <ConfirmSubmitButton
                      message="Remove this listing from the site?"
                      className="btn-danger px-3 text-xs"
                    >
                      <TrashIcon className="size-4" aria-hidden />
                      Remove listing
                    </ConfirmSubmitButton>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="sellers-heading" className="space-y-3">
        <h2 id="sellers-heading" className="flex items-center gap-2 text-lg font-medium">
          <ShieldIcon className="size-5 text-brand" aria-hidden />
          Sellers
        </h2>
        <div className="card divide-y divide-line">
          {sellers.length === 0 && <p className="p-4 text-sm text-muted">No sellers yet.</p>}
          {sellers.map((seller) => (
            <div key={seller.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="flex items-center gap-2 font-medium">
                  {seller.name ?? "Unnamed seller"}
                  {seller.verified && <span className="badge bg-brand-soft text-brand">Verified</span>}
                </p>
                <p className="text-xs text-muted">
                  {seller.count} listing{seller.count === 1 ? "" : "s"}
                  {seller.whatsapp ? ` · ${formatWhatsappForOwner(seller.whatsapp)}` : ""}
                </p>
              </div>
              <form action={setSellerVerifiedAction}>
                <input type="hidden" name="sellerId" value={seller.id} />
                <input type="hidden" name="verified" value={seller.verified ? "false" : "true"} />
                <button type="submit" className="btn-secondary px-3 text-xs">
                  {seller.verified ? "Remove verification" : "Mark verified"}
                </button>
              </form>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="listings-heading" className="space-y-3">
        <h2 id="listings-heading" className="text-lg font-medium">
          All listings
        </h2>
        <div className="card divide-y divide-line">
          {listings.length === 0 && <p className="p-4 text-sm text-muted">No listings yet.</p>}
          {listings.map((listing) => (
            <div key={listing.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
              <div className="min-w-0">
                <Link href={`/listings/${listing.id}`} className="font-medium hover:text-brand">
                  {listing.title}
                </Link>
                <p className="text-xs text-muted">
                  {listing.route} · {formatEventDate(listing.event_at)} · {formatPrice(listing.price)} ·{" "}
                  {listing.seller_name ?? "Unknown seller"}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <span className="badge bg-surface-2 text-muted">{CATEGORY_META[listing.category].label}</span>
                  <span className="badge bg-surface-2 text-muted">{listing.status}</span>
                  {BOOST_ENABLED && listing.is_boosted && (
                    <span className="badge bg-accent-soft text-accent">Boosted</span>
                  )}
                  {listing.report_count > 0 && (
                    <span className="badge bg-danger-soft text-danger">
                      {listing.report_count} report{listing.report_count === 1 ? "" : "s"}
                    </span>
                  )}
                </div>
              </div>
                            <div className="flex flex-wrap items-center gap-2">
                {listing.status !== "sold" && (
                  <form action={adminSetListingStatusAction}>
                    <input type="hidden" name="listingId" value={listing.id} />
                    <input
                      type="hidden"
                      name="status"
                      value={listing.status === "hidden" ? "active" : "hidden"}
                    />
                    <button type="submit" className="btn-secondary px-3 text-xs">
                      {listing.status === "hidden" ? "Show on board" : "Hide from board"}
                    </button>
                  </form>
                )}
                <form action={adminRemoveListingAction}>
                  <input type="hidden" name="listingId" value={listing.id} />
                  <ConfirmSubmitButton
                    message={`Remove "${listing.title}" from the site?`}
                    className="btn-danger px-3 text-xs"
                  >
                    <TrashIcon className="size-4" aria-hidden /> Remove
                  </ConfirmSubmitButton>
                </form>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
