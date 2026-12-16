"use server";

import { revalidatePath, updateTag } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation";

export type AdminState = { error?: string; success?: string };

async function requireAdmin() {
  const supabase = await createServerSupabase();
  if (!supabase) return { supabase: null, error: "The site is not connected to Supabase yet." };
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { supabase, error: "Please sign in." };
  const { data: profile } = await supabase.rpc("get_my_profile");
  if (!profile?.is_admin) return { supabase, error: "This page is for moderators only." };
  return { supabase, error: null };
}

function refreshAdminViews() {
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/browse");
  revalidatePath("/dashboard");
}

export async function setSellerVerifiedAction(formData: FormData): Promise<void> {
  const auth = await requireAdmin();
  if (!auth.supabase || auth.error) return;

  const sellerId = formData.get("sellerId");
  const verified = String(formData.get("verified") ?? "") === "true";
  if (!isUuid(sellerId)) return;

  await auth.supabase.rpc("admin_set_verified", { p_seller: sellerId, p_verified: verified });
  refreshAdminViews();
}

export async function adminRemoveListingAction(formData: FormData): Promise<void> {
  const auth = await requireAdmin();
  if (!auth.supabase || auth.error) return;

  const listingId = formData.get("listingId");
  if (!isUuid(listingId)) return;

  await auth.supabase.rpc("admin_remove_listing", { p_listing: listingId });
  refreshAdminViews();
}

/** Hides a pass from the board without deleting its reports. */
export async function adminSetListingStatusAction(formData: FormData): Promise<void> {
  const auth = await requireAdmin();
  if (!auth.supabase || auth.error) return;

  const listingId = formData.get("listingId");
  const status = String(formData.get("status") ?? "");
  if (!isUuid(listingId)) return;
  if (status !== "active" && status !== "hidden") return;

  await auth.supabase.rpc("admin_set_listing_status", { p_listing: listingId, p_status: status });
  refreshAdminViews();
}

export async function adminResolveReportAction(formData: FormData): Promise<void> {
  const auth = await requireAdmin();
  if (!auth.supabase || auth.error) return;

  const reportId = formData.get("reportId");
  const status = String(formData.get("status") ?? "resolved");
  if (!isUuid(reportId)) return;
  if (status !== "resolved" && status !== "dismissed" && status !== "open") return;

  await auth.supabase.rpc("admin_resolve_report", { p_report: reportId, p_status: status });
  refreshAdminViews();
}
