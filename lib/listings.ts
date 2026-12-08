import { createServerSupabase } from "./supabase/server";
import type { AdminListingRow, Category, Listing, MyProfile, ReportRow, SellerSummary } from "./types";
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
  category?: Category | "all";
  /** ISO date (YYYY-MM-DD) in IST; listings on that calendar day only. */
  date?: string;
  sort?: "soonest" | "newest" | "cheapest";
  limit?: number;
}

export interface FeedResult {
  listings: Listing[];
  configured: boolean;
  error: string | null;
}

export async function getFeed(filters: FeedFilters = {}): Promise<FeedResult> {
  const supabase = await createServerSupabase();
  if (!supabase) return { listings: [], configured: false, error: null };

  let query = supabase
    .from("listings")
    .select(LISTING_COLUMNS)
    .eq("status", "active")
    .gte("event_at", new Date().toISOString());

  if (filters.category && filters.category !== "all" && (CATEGORIES as readonly string[]).includes(filters.category)) {
    query = query.eq("category", filters.category);
  }

  const search = filters.q ? escapeSearch(filters.q) : "";
  if (search) {
    query = query.or(`title.ilike.%${search}%,route.ilike.%${search}%,note.ilike.%${search}%`);
  }

  if (filters.date && /^\d{4}-\d{2}-\d{2}$/.test(filters.date)) {
    const start = new Date(`${filters.date}T00:00:00+05:30`);
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
    if (!Number.isNaN(start.getTime())) {
      query = query.gte("event_at", start.toISOString()).lt("event_at", end.toISOString());
    }
  }

  // Boosted listings always float to the top of the feed.
  if (filters.sort === "newest") {
    query = query.order("is_boosted", { ascending: false }).order("created_at", { ascending: false });
  } else if (filters.sort === "cheapest") {
    query = query.order("is_boosted", { ascending: false }).order("price", { ascending: true });
  } else {
    query = query.order("is_boosted", { ascending: false }).order("event_at", { ascending: true });
  }

  const { data, error } = await query.limit(filters.limit ?? 60);

  if (error) {
    return { listings: [], configured: true, error: error.message };
  }
  return { listings: (data as unknown as RawListing[]).map(mapListing), configured: true, error: null };
}

export async function getListingById(id: string): Promise<Listing | null> {
  const supabase = await createServerSupabase();
  if (!supabase) return null;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;

  const { data, error } = await supabase.from("listings").select(LISTING_COLUMNS).eq("id", id).maybeSingle();
  if (error || !data) return null;
  return mapListing(data as unknown as RawListing);
}

export async function getMyListings(): Promise<Listing[]> {
  const supabase = await createServerSupabase();
  if (!supabase) return [];
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return [];

  const { data, error } = await supabase
    .from("listings")
    .select(LISTING_COLUMNS)
    .eq("seller_id", userData.user.id)
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return (data as unknown as RawListing[]).map(mapListing);
}

export async function getMyProfile(): Promise<MyProfile | null> {
  const supabase = await createServerSupabase();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc("get_my_profile");
    if (error || !data) return null;
    return data as MyProfile;
  } catch {
    return null;
  }
}

/** The seller's own number, only returned to the owner — used to prefill the edit form. */
export async function getMyListingWhatsapp(listingId: string): Promise<string | null> {
  const supabase = await createServerSupabase();
  if (!supabase) return null;
  if (!/^[0-9a-f-]{36}$/i.test(listingId)) return null;
  try {
    const { data, error } = await supabase.rpc("get_my_listing_whatsapp", { p_listing: listingId });
    if (error || typeof data !== "string") return null;
    return data;
  } catch {
    return null;
  }
}

/* ------------------------------- admin data ------------------------------- */

export async function getAdminReports(): Promise<ReportRow[]> {
  const supabase = await createServerSupabase();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase.rpc("admin_list_reports");
    if (error || !data) return [];
    return data as ReportRow[];
  } catch {
    return [];
  }
}

export async function getAdminListings(): Promise<AdminListingRow[]> {
  const supabase = await createServerSupabase();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase.rpc("admin_list_listings");
    if (error || !data) return [];
    return data as AdminListingRow[];
  } catch {
    return [];
  }
}
