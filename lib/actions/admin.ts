"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";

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

  const sellerId = String(formData.get("sellerId") ?? "");
  const verified = String(formData.get("verified") ?? "") === "true";
  if (!/^[0-9a-f-]{36}$/i.test(sellerId)) return;

  await auth.supabase.rpc("admin_set_verified", { p_seller: sellerId, p_verified: verified });
  refreshAdminViews();
}

export async function adminRemoveListingAction(formData: FormData): Promise<void> {
  const auth = await requireAdmin();
  if (!auth.supabase || auth.error) return;

  const listingId = String(formData.get("listingId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(listingId)) return;

  await auth.supabase.rpc("admin_remove_listing", { p_listing: listingId });
  refreshAdminViews();
}

export async function adminResolveReportAction(formData: FormData): Promise<void> {
  const auth = await requireAdmin();
  if (!auth.supabase || auth.error) return;

  const reportId = String(formData.get("reportId") ?? "");
  const status = String(formData.get("status") ?? "resolved");
  if (!/^[0-9a-f-]{36}$/i.test(reportId)) return;
  if (status !== "resolved" && status !== "dismissed" && status !== "open") return;

  await auth.supabase.rpc("admin_resolve_report", { p_report: reportId, p_status: status });
  refreshAdminViews();
}
