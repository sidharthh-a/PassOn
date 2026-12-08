"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabase, getCurrentUser } from "@/lib/supabase/server";
import { validateReport } from "@/lib/validation";

export type ReportState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  success?: string;
};

const MAX_REPORTS_PER_DAY = 10;

export async function reportListingAction(_prev: ReportState, formData: FormData): Promise<ReportState> {
  const supabase = await createServerSupabase();
  if (!supabase) return { error: "Reporting is unavailable until the site is connected to Supabase." };

  const user = await getCurrentUser();
  if (!user) return { error: "Please sign in to report a listing." };

  const listingId = String(formData.get("listingId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(listingId)) return { error: "That listing could not be found." };

  const parsed = validateReport({
    reason: String(formData.get("reason") ?? ""),
    details: String(formData.get("details") ?? ""),
  });
  if (!parsed.ok || !parsed.data) return { fieldErrors: parsed.errors };

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await supabase
    .from("reports")
    .select("id", { count: "exact", head: true })
    .eq("reporter_id", user.id)
    .gte("created_at", since);

  if ((count ?? 0) >= MAX_REPORTS_PER_DAY) {
    return { error: "You have sent a lot of reports today. Please email us directly if it is urgent." };
  }

  const { error } = await supabase.from("reports").insert({
    listing_id: listingId,
    reason: parsed.data.reason,
    details: parsed.data.details,
  });

  if (error) {
    if (/duplicate|unique/i.test(error.message)) {
      return { success: "You have already reported this listing. Our team will take a look." };
    }
    return { error: "Could not send the report right now. Please try again." };
  }

  revalidatePath("/admin");
  return { success: "Thanks — the report is with our moderators." };
}
