"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { MAX_LISTINGS_PER_DAY, validateListingInput, type FieldErrors } from "@/lib/validation";
import type { ListingFormValues } from "@/lib/validation";

export type ActionState = {
  error?: string;
  fieldErrors?: FieldErrors;
  success?: string;
};

const NOT_CONFIGURED =
  "The site is not connected to Supabase yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local, then restart the server.";

function readForm(formData: FormData): ListingFormValues {
  return {
    title: String(formData.get("title") ?? ""),
    category: String(formData.get("category") ?? ""),
    route: String(formData.get("route") ?? ""),
    eventAt: String(formData.get("eventAt") ?? ""),
    price: String(formData.get("price") ?? ""),
    note: String(formData.get("note") ?? ""),
    whatsapp: String(formData.get("whatsapp") ?? ""),
  };
}

/** Turns Postgres/PostgREST errors into something a student can act on. */
function friendlyDbError(message: string): string {
  if (/does not exist|schema cache|relation/i.test(message)) {
    return "The database tables are missing. Run supabase/schema.sql in your Supabase SQL editor first.";
  }
  if (/rate limit|at most 5 listings/i.test(message)) {
    return `You have reached the limit of ${MAX_LISTINGS_PER_DAY} new listings per 24 hours. Please try again tomorrow.`;
  }
  if (/row-level security|permission denied/i.test(message)) {
    return "You do not have permission to change this listing.";
  }
  return "Something went wrong while saving. Please try again.";
}

async function requireSeller() {
  const supabase = await createServerSupabase();
  if (!supabase) return { supabase: null, user: null, error: NOT_CONFIGURED };
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { supabase, user: null, error: "Please sign in to continue." };
  return { supabase, user: data.user, error: null };
}

export async function createListingAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await requireSeller();
  if (!auth.supabase || !auth.user) return { error: auth.error ?? "Please sign in to continue." };

  const parsed = validateListingInput(readForm(formData));
  if (!parsed.ok) return { fieldErrors: parsed.errors };

  // App-level rate limit (the database trigger enforces the same rule again).
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await auth.supabase
    .from("listings")
    .select("id", { count: "exact", head: true })
    .eq("seller_id", auth.user.id)
    .gte("created_at", since);

  if ((count ?? 0) >= MAX_LISTINGS_PER_DAY) {
    return {
      error: `You can post ${MAX_LISTINGS_PER_DAY} listings per day. Your other listings are still live — try again in 24 hours.`,
    };
  }

  const { data, error } = await auth.supabase
    .from("listings")
    .insert({
      ...parsed.data,
      seller_id: auth.user.id,
      status: "active",
    })
    .select("id")
    .single();

  if (error) return { error: friendlyDbError(error.message) };

  revalidatePath("/");
  revalidatePath("/browse");
  revalidatePath("/dashboard");
  redirect(`/listings/${data.id}?created=1`);
}

export async function updateListingAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await requireSeller();
  if (!auth.supabase || !auth.user) return { error: auth.error ?? "Please sign in to continue." };

  const id = String(formData.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { error: "That listing could not be found." };

  const parsed = validateListingInput(readForm(formData));
  if (!parsed.ok) return { fieldErrors: parsed.errors };

  const { data, error } = await auth.supabase
    .from("listings")
    .update(parsed.data)
    .eq("id", id)
    .eq("seller_id", auth.user.id)
    .select("id");

  if (error) return { error: friendlyDbError(error.message) };
  if (!data || data.length === 0) return { error: "That listing could not be found, or it is not yours." };

  revalidatePath("/");
  revalidatePath("/browse");
  revalidatePath("/dashboard");
  revalidatePath(`/listings/${id}`);
  redirect(`/dashboard?updated=1`);
}

export async function markListingSoldAction(formData: FormData): Promise<void> {
  const auth = await requireSeller();
  if (!auth.supabase || !auth.user) return;

  const id = String(formData.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;

  await auth.supabase
    .from("listings")
    .update({ status: "sold" })
    .eq("id", id)
    .eq("seller_id", auth.user.id);

  revalidatePath("/");
  revalidatePath("/browse");
  revalidatePath("/dashboard");
  revalidatePath(`/listings/${id}`);
}

export async function deleteListingAction(formData: FormData): Promise<void> {
  const auth = await requireSeller();
  if (!auth.supabase || !auth.user) return;

  const id = String(formData.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;

  await auth.supabase.from("listings").delete().eq("id", id).eq("seller_id", auth.user.id);

  revalidatePath("/");
  revalidatePath("/browse");
  revalidatePath("/dashboard");
}

export async function toggleBoostAction(formData: FormData): Promise<void> {
  const auth = await requireSeller();
  if (!auth.supabase || !auth.user) return;

  const id = String(formData.get("id") ?? "");
  const boosted = String(formData.get("boosted") ?? "") === "true";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;

  await auth.supabase
    .from("listings")
    .update({ is_boosted: boosted })
    .eq("id", id)
    .eq("seller_id", auth.user.id);

  revalidatePath("/");
  revalidatePath("/browse");
  revalidatePath("/dashboard");
}

export async function updateProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await requireSeller();
  if (!auth.supabase || !auth.user) return { error: auth.error ?? "Please sign in to continue." };

  const displayName = String(formData.get("displayName") ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (displayName.length < 2) return { fieldErrors: { displayName: "Use at least 2 characters." } };
  if (displayName.length > 40) return { fieldErrors: { displayName: "Keep it under 40 characters." } };

  const { error } = await auth.supabase
    .from("profiles")
    .update({ display_name: displayName })
    .eq("id", auth.user.id);

  if (error) return { error: friendlyDbError(error.message) };

  revalidatePath("/dashboard");
  return { success: "Display name updated." };
}
