"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { BOOST_ENABLED } from "@/lib/config";
import { timed } from "@/lib/perf";
import { createServerSupabase } from "@/lib/supabase/server";
import {
  MAX_LISTINGS_PER_DAY,
  isUuid,
  readListingForm,
  validateDisplayName,
  validateListingInput,
  type FieldErrors,
} from "@/lib/validation";

export type ActionState = {
  error?: string;
  fieldErrors?: FieldErrors;
  success?: string;
};

const NOT_CONFIGURED =
  "The site is not connected to Supabase yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local, then restart the server.";

/** Refresh every surface that lists passes; the detail page only when it is affected. */
function refreshListingViews(listingId?: string) {
  updateTag("listings");
  revalidatePath("/");
  revalidatePath("/browse");
  revalidatePath("/dashboard");
  if (listingId) revalidatePath(`/listings/${listingId}`);
}

/** All listing ids arrive from the browser; accept only UUIDs. */
function readListingId(formData: FormData): string | null {
  const id = formData.get("id");
  return isUuid(id) ? id : null;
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
  const { data } = await timed("action.getUser", () => supabase.auth.getUser());
  if (!data.user) return { supabase, user: null, error: "Please sign in to continue." };
  return { supabase, user: data.user, error: null };
}

export async function createListingAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await requireSeller();
  if (!auth.supabase || !auth.user) return { error: auth.error ?? "Please sign in to continue." };

  const parsed = validateListingInput(readListingForm(formData));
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

  refreshListingViews();
  redirect(`/listings/${data.id}?created=1`);
}

export async function updateListingAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await requireSeller();
  if (!auth.supabase || !auth.user) return { error: auth.error ?? "Please sign in to continue." };

  const id = readListingId(formData);
  if (!id) return { error: "That listing could not be found." };

  const parsed = validateListingInput(readListingForm(formData));
  if (!parsed.ok) return { fieldErrors: parsed.errors };

  const { data, error } = await auth.supabase
    .from("listings")
    .update(parsed.data)
    .eq("id", id)
    .eq("seller_id", auth.user.id)
    .select("id");

  if (error) return { error: friendlyDbError(error.message) };
  if (!data || data.length === 0) return { error: "That listing could not be found, or it is not yours." };

  refreshListingViews(id);
  redirect(`/dashboard?updated=1`);
}

export async function markListingSoldAction(formData: FormData): Promise<void> {
  const auth = await requireSeller();
  if (!auth.supabase || !auth.user) return;

  const id = readListingId(formData);
  if (!id) return;

  await auth.supabase
    .from("listings")
    .update({ status: "sold" })
    .eq("id", id)
    .eq("seller_id", auth.user.id);

  refreshListingViews(id);
}

export async function deleteListingAction(formData: FormData): Promise<void> {
  const auth = await requireSeller();
  if (!auth.supabase || !auth.user) return;

  const id = readListingId(formData);
  if (!id) return;

  await auth.supabase.from("listings").delete().eq("id", id).eq("seller_id", auth.user.id);

  refreshListingViews();
}

export async function toggleBoostAction(formData: FormData): Promise<void> {
  // Boost is off: do nothing until the flag is turned on in lib/config.ts.
  if (!BOOST_ENABLED) return;
  const auth = await requireSeller();
  if (!auth.supabase || !auth.user) return;

  const id = readListingId(formData);
  const boosted = String(formData.get("boosted") ?? "") === "true";
  if (!id) return;

  await auth.supabase
    .from("listings")
    .update({ is_boosted: boosted })
    .eq("id", id)
    .eq("seller_id", auth.user.id);

  refreshListingViews();
}

export async function updateProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await requireSeller();
  if (!auth.supabase || !auth.user) return { error: auth.error ?? "Please sign in to continue." };

  const parsedName = validateDisplayName(formData.get("displayName"));
  if (parsedName.error) return { fieldErrors: { displayName: parsedName.error } };
  const displayName = parsedName.name;

  const { error } = await auth.supabase
    .from("profiles")
    .update({ display_name: displayName })
    .eq("id", auth.user.id);

  if (error) return { error: friendlyDbError(error.message) };

  revalidatePath("/dashboard");
  return { success: "Display name updated." };
}
