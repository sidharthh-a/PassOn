import Link from "next/link";
import { BrowseFilters } from "@/components/browse-filters";
import { ListingsGrid } from "@/components/listings-grid";
import { SafetyBanner } from "@/components/safety-banner";
import { SetupNotice } from "@/components/setup-notice";
import { CATEGORY_META, isUpcomingDateValue, upcomingDays } from "@/lib/format";
import { BROWSE_PAGE_SIZE, getFeed, getRouteSuggestions } from "@/lib/listings";
import { buildMetadata } from "@/lib/metadata";
import { isValidCategory } from "@/lib/validation";
import type { Category } from "@/lib/types";

export const metadata = buildMetadata({
  title: "Browse passes",
  description: "Search spare train, bus, movie and event passes posted by students.",
  path: "/browse",
});

export const dynamic = "force-dynamic";

type SearchParams = {
  q?: string | string[];
  from?: string | string[];
  to?: string | string[];
  category?: string | string[];
  date?: string | string[];
  sort?: string | string[];
  page?: string | string[];
};

/** Keeps every filter while changing only the page number. */
function pageHref(params: SearchParams, page: number): string {
  const query = new URLSearchParams();
  for (const key of ["q", "from", "to", "category", "date", "sort"] as const) {
    const value = first(params[key]);
    if (value) query.set(key, value);
  }
  if (page > 1) query.set("page", String(page));
  const search = query.toString();
  return search ? `/browse?${search}` : "/browse";
}

function first(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export default async function BrowsePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const q = first(params.q).slice(0, 80);
  const from = first(params.from).slice(0, 80);
  const to = first(params.to).slice(0, 80);
  const categoryParam = first(params.category);
  const category: Category | "all" = isValidCategory(categoryParam) ? categoryParam : "all";
  const rawDate = first(params.date);
  // Only real dates from today onward (IST) reach the filter and the chips.
  const date = isUpcomingDateValue(rawDate) ? rawDate : "";
  const sortParam = first(params.sort);
  const sort = sortParam === "newest" || sortParam === "cheapest" ? sortParam : "soonest";
  const pageParam = Number.parseInt(first(params.page), 10);
  const page = Number.isFinite(pageParam) && pageParam > 0 ? Math.min(pageParam, 500) : 1;

  const [{ listings, configured, error, hasMore }, placeSuggestions] = await Promise.all([
    getFeed({
      q,
      from,
      to,
      category,
      date,
      sort,
      page,
      limit: BROWSE_PAGE_SIZE,
    }),
    getRouteSuggestions(),
  ]);
  const filtered = Boolean(q || from || to || date || category !== "all");

  return (
    <div className="shell space-y-6 page-pad">
      <header>
        <h1 className="text-3xl font-semibold tracking-[-0.02em]">Browse passes</h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
          Everything here is posted by students: trains, buses, shows and events. Listings disappear on their
          own after the travel or show time.
        </p>
      </header>

      {!configured && <SetupNotice />}
      {error && (
        <p className="rounded-2xl border border-danger/30 bg-danger-soft p-3 text-sm text-danger" role="alert">
          Could not load listings: {error}
        </p>
      )}

      <BrowseFilters
        category={category}
        q={q}
        from={from}
        to={to}
        date={date}
        sort={sort}
        resultCount={listings.length}
        days={upcomingDays(7)}
        placeSuggestions={placeSuggestions}
      />

      {filtered && (
        <p className="text-xs text-muted">
          Page {page} · {listings.length} result{listings.length === 1 ? "" : "s"}
          {category !== "all" ? ` in ${CATEGORY_META[category].plural}` : ""}
          {q ? ` for “${q}”` : ""}
          {from || to ? ` on ${from || "anywhere"} → ${to || "anywhere"}` : ""}
          {date ? ` on ${date}` : ""}.
        </p>
      )}

      {listings.length > 0 ? (
        <ListingsGrid listings={listings} />
      ) : (
        <div className="rounded-3xl border border-line px-5 py-8 text-center">
          <p className="text-base font-medium">
            {filtered ? "No passes match these filters" : "No passes on the board yet"}
          </p>
          <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-muted">
            {filtered
              ? "Try a broader search, or post a pass yourself."
              : "When students post spare tickets, they show up here."}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {filtered && (
              <Link href="/browse" className="btn-primary px-5">
                Clear filters
              </Link>
            )}
            <Link href="/dashboard/new" className="btn-secondary px-5">
              Post a pass
            </Link>
          </div>
        </div>
      )}

      {(page > 1 || hasMore) && (
        <nav aria-label="Pagination" className="flex items-center justify-between gap-3 border-t border-line pt-5">
          {page > 1 ? (
            <Link href={pageHref(params, page - 1)} className="btn-secondary min-h-11" rel="prev">
              Previous page
            </Link>
          ) : (
            <span />
          )}
          <span className="text-xs text-muted">Page {page}</span>
          {hasMore ? (
            <Link href={pageHref(params, page + 1)} className="btn-secondary min-h-11" rel="next">
              Next page
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}

      <SafetyBanner />
      <p className="text-center text-xs text-muted">
        Selling instead?{" "}
        <Link href="/dashboard/new" className="link">
          Post your spare pass
        </Link>
        .
      </p>
    </div>
  );
}
