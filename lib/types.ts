export const CATEGORIES = ["train", "bus", "movie", "event"] as const;

export type Category = (typeof CATEGORIES)[number];
export type ListingStatus = "active" | "sold" | "hidden";
export type ReportStatus = "open" | "resolved" | "dismissed";

export interface SellerSummary {
  display_name: string | null;
  is_verified: boolean;
}

export interface Listing {
  id: string;
  seller_id: string;
  title: string;
  category: Category;
  route: string;
  event_at: string;
  price: number;
  note: string | null;
  status: ListingStatus;
  is_boosted: boolean;
  created_at: string;
  seller: SellerSummary | null;
}

/** Fields the dashboard needs for one of the seller's listings. */
export type MyListing = Pick<
  Listing,
  "id" | "title" | "category" | "route" | "event_at" | "price" | "status" | "created_at"
>;

/** Fields the edit form needs for one of the seller's listings. */
export type EditListingValues = Pick<Listing, "id" | "title" | "category" | "route" | "event_at" | "price" | "note">;

export interface MyProfile {
  id: string;
  display_name: string | null;
  phone: string | null;
  is_verified: boolean;
  is_admin: boolean;
  created_at: string;
}

export interface ReportRow {
  id: string;
  listing_id: string;
  listing_title: string | null;
  reason: string;
  details: string | null;
  status: ReportStatus;
  created_at: string;
  reporter_id: string | null;
}

export interface AdminListingRow {
  id: string;
  title: string;
  category: Category;
  route: string;
  event_at: string;
  price: number;
  status: ListingStatus;
  is_boosted: boolean;
  created_at: string;
  seller_id: string;
  seller_name: string | null;
  seller_whatsapp: string | null;
  is_verified: boolean;
  report_count: number;
}

export const REPORT_REASONS = [
  "Suspected scam or fake ticket",
  "Price looks wrong or misleading",
  "Ticket already sold",
  "Abusive or inappropriate listing",
  "Something else",
] as const;
