import { unstable_cache } from "next/cache";
import { cache } from "react";
import { timed } from "@/lib/perf";
import { istDayRange } from "./format";
import { splitRoute } from "./routes";
import { createPublicSupabase, createServerSupabase, getCurrentUser } from "./supabase/server";
import type { AdminListingRow, Category, EditListingValues, Listing, MyListing, MyProfile, ReportRow, SellerSummary } from "./types";
import { CATEGORIES } from "./types";

const LISTING_COLUMNS =
  "id,seller_id,title,category,route,event_at,price,note,status,is_boosted,created_at,seller:profiles!listings_seller_id_fkey(display_name,is_verified)";

type RawListing = Omit<Listing, "seller"> & { seller: SellerSummary | SellerSummary[] | null };

function normalizeSeller(value: RawListing["seller"]): SellerSummary | null {
  if (!value) return null;
  if (Array.isArray(value)) return value[0] ?? null;
  return value;
}

function mapListing(row: RawListing): Listing {
  return {
    id: row.id,
    seller_id: row.seller_id,
    title: row.title,
    category: row.category,
    route: row.route,
    event_at: row.event_at,
    price: Number(row.price),
    note: row.note,
    status: row.status,
    is_boosted: Boolean(row.is_boosted),
    created_at: row.created_at,
    seller: normalizeSeller(row.seller),
  };
}

/** PostgREST `or`/`ilike` filters are comma and paren sensitive — strip those. */
function escapeSearch(term: string): string {
  return term.replace(/[,()%\\]/g, " ").trim().slice(0, 80);
}

export interface FeedFilters {
  q?: string;
  /** Free-text city or station, matched anywhere in the route. */
  from?: string;
  to?: string;
  category?: Category | "all";
  /** ISO date (YYYY-MM-DD) in IST; listings on that calendar day only. */
  date?: string;
  sort?: "soonest" | "newest" | "cheapest";
  /** Page size. Browse passes 24; the home page asks for 6. */
  limit?: number;
  /** 1-based page number. */
  page?: number;
  /**
   * Ask Postgres for an exact total. Only the home page uses it; Browse shows
   * the rows it has and skips this extra count on every filter tap.
   */
  withCount?: boolean;
}

export interface FeedResult {
  listings: Listing[];
  configured: boolean;
  error: string | null;
  /** True when another page exists after this one. */
  hasMore: boolean;
  /** Total rows that match the filters, from the same query. */
  total: number | null;
}

export const BROWSE_PAGE_SIZE = 24;

export async function getFeed(filters: FeedFilters = {}): Promise<FeedResult> {
  const supabase = createPublicSupabase();
  if (!supabase) return { listings: [], configured: false, error: null, hasMore: false, total: null };

  let query = supabase
    .from("listings")
    // The home page also needs the live total; other feeds skip the exact count.
    .select(LISTING_COLUMNS, filters.withCount ? { count: "exact" } : undefined)
    .eq("status", "active")
    .gte("event_at", new Date().toISOString());

  if (filters.category && filters.category !== "all" && (CATEGORIES as readonly string[]).includes(filters.category)) {
    query = query.eq("category", filters.category);
  }

  const search = filters.q ? escapeSearch(filters.q) : "";
  if (search) {
    query = query.or(`title.ilike.%${search}%,route.ilike.%${search}%,note.ilike.%${search}%`);
  }

  const routeFrom = filters.from ? escapeSearch(filters.from) : "";
  if (routeFrom) query = query.ilike("route", `%${routeFrom}%`);
  const routeTo = filters.to ? escapeSearch(filters.to) : "";
  if (routeTo) query = query.ilike("route", `%${routeTo}%`);

  // Any valid future date works; invalid or past values are ignored.
  const dayRange = filters.date ? istDayRange(filters.date) : null;
  if (dayRange) {
    query = query.gte("event_at", dayRange.start).lt("event_at", dayRange.end);
  }

  // Sort only by the chosen order. Boost does not affect placement.
  if (filters.sort === "newest") {
    query = query.order("created_at", { ascending: false });
  } else if (filters.sort === "cheapest") {
    query = query.order("price", { ascending: true });
  } else {
    query = query.order("event_at", { ascending: true });
  }

  const pageSize = filters.limit ?? BROWSE_PAGE_SIZE;
  const page = Math.max(1, Math.trunc(filters.page ?? 1));
  const from = (page - 1) * pageSize;

  // One extra row tells us whether a next page exists.
  const { data, error, count } = await timed("db.getFeed", () => query.range(from, from + pageSize));

  if (error) {
    return { listings: [], configured: true, error: error.message, hasMore: false, total: null };
  }
  const rows = (data as unknown as RawListing[]).map(mapListing);
  return {
    listings: rows.slice(0, pageSize),
    configured: true,
    error: null,
    hasMore: rows.length > pageSize,
    total: count ?? null,
  };
}

/**
 * Home page data: six cards plus the live count, fetched together and cached
 * for a minute under the "listings" tag. Listing actions expire the tag so a
 * new post shows at once.
 */
export const getHomeData = unstable_cache(
  async (): Promise<{ listings: Listing[]; configured: boolean; liveTotal: number | null }> => {
    const feed = await getFeed({ limit: 6, withCount: true });
    return { listings: feed.listings, configured: feed.configured, liveTotal: feed.total };
  },
  ["home-data"],
  { revalidate: 60, tags: ["listings"] },
);

/**
 * Place suggestions for the From/To autocomplete, built only from routes that
 * real users posted. Cached for a minute under the "listings" tag, so listing
 * actions refresh it and an empty board returns an empty list.
 */
export const getRouteSuggestions = unstable_cache(
  async (): Promise<string[]> => {
    const supabase = createPublicSupabase();
    if (!supabase) return [];
    try {
      const { data, error } = await timed("db.routeSuggestions", () =>
        supabase
          .from("listings")
          .select("route")
          .eq("status", "active")
          .gte("event_at", new Date().toISOString())
          .order("event_at", { ascending: true })
          .limit(500),
      );
      if (error || !data) return [];

      const seen = new Set<string>();
      for (const row of data as { route: string | null }[]) {
        const parts = row.route ? splitRoute(row.route) : null;
        if (!parts) continue;
        const from = parts.from.slice(0, 80);
        const to = parts.to.slice(0, 80);
        if (from) seen.add(from);
        if (to) seen.add(to);
      }
      return [...seen].sort((a, b) => a.localeCompare(b)).slice(0, 40);
    } catch {
      return [];
    }
  },
  ["route-suggestions"],
  { revalidate: 60, tags: ["listings"] },
);

/** True number of live passes, independent of any page size. */
export async function getLiveCount(): Promise<number | null> {
  const supabase = createPublicSupabase();
  if (!supabase) return null;

  const { count, error } = await supabase
    .from("listings")
    .select("id", { count: "exact", head: true })
    .eq("status", "active")
    .gte("event_at", new Date().toISOString());

  if (error) return null;
  return count ?? 0;
}

/**
 * One listing, cached for 60 s under the "listings" tag and de-duplicated
 * inside a single render (generateMetadata and the page share one query).
 * Listing actions expire the tag at once, so sold/edited rows refresh.
 */
const getListingCached = unstable_cache(
  async (id: string): Promise<Listing | null> => {
    const supabase = createPublicSupabase();
    if (!supabase) return null;
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;

    const { data, error } = await timed("db.getListingById", () =>
      supabase.from("listings").select(LISTING_COLUMNS).eq("id", id).maybeSingle(),
    );
    if (error || !data) return null;
    return mapListing(data as unknown as RawListing);
  },
  ["listing-by-id"],
  { revalidate: 60, tags: ["listings"] },
);

export const getListingById = cache((id: string) => getListingCached(id));

/** The dashboard card and past row only need these fields, not note, seller or boost flags. */
const MY_LISTING_COLUMNS = "id,title,category,route,event_at,price,status,created_at";

export async function getMyListings(): Promise<MyListing[]> {
  // React cache(): shares the page's single getUser() call inside one request.
  const user = await getCurrentUser();
  if (!user) return [];
  const supabase = await createServerSupabase();
  if (!supabase) return [];

  const { data, error } = await timed("db.getMyListings", () =>
    supabase
      .from("listings")
      .select(MY_LISTING_COLUMNS)
      .eq("seller_id", user.id)
      .order("created_at", { ascending: false })
      // A seller can post 5 a day, so 100 covers months of history and keeps the
      // dashboard payload bounded.
      .limit(100),
  );

  if (error || !data) return [];
  return (data as unknown as MyListing[]).map((row) => ({ ...row, price: Number(row.price) }));
}

/**
 * One listing for the edit form, with ownership checked in the same query
 * (no separate read followed by a seller_id comparison).
 */
export async function getMyListingForEdit(id: string): Promise<EditListingValues | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createServerSupabase();
  if (!supabase) return null;

  const { data, error } = await timed("db.getMyListingForEdit", () =>
    supabase
      .from("listings")
      .select("id,title,category,route,event_at,price,note")
      .eq("id", id)
      .eq("seller_id", user.id)
      .maybeSingle(),
  );

  if (error || !data) return null;
  const row = data as unknown as EditListingValues;
  return { ...row, price: Number(row.price) };
}

/** Single-row RPC reads share the same "not configured or failed → null" guard. */
async function readRpc<T>(fn: string, args?: Record<string, unknown>): Promise<T | null> {
  const supabase = await createServerSupabase();
  if (!supabase) return null;
  try {
    const { data, error } = await timed(`rpc.${fn}`, () => supabase.rpc(fn, args));
    return error || data == null ? null : (data as T);
  } catch {
    return null;
  }
}

export async function getMyProfile(): Promise<MyProfile | null> {
  return readRpc<MyProfile>("get_my_profile");
}

/** The seller's own number, only returned to the owner — used to prefill the edit form. */
export async function getMyListingWhatsapp(listingId: string): Promise<string | null> {
  if (!/^[0-9a-f-]{36}$/i.test(listingId)) return null;
  const whatsapp = await readRpc<string>("get_my_listing_whatsapp", { p_listing: listingId });
  return typeof whatsapp === "string" ? whatsapp : null;
}

/* ------------------------------- admin data ------------------------------- */

export async function getAdminReports(): Promise<ReportRow[]> {
  return (await readRpc<ReportRow[]>("admin_list_reports")) ?? [];
}

export async function getAdminListings(): Promise<AdminListingRow[]> {
  return (await readRpc<AdminListingRow[]>("admin_list_listings")) ?? [];
}
