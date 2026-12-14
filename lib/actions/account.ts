"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";

export type AccountState = { error?: string };

/**
 * Deletes the signed-in user's profile, listings, reports and auth record.
 * delete_my_account() runs as a security definer and re-checks auth.uid().
 */
export async function deleteAccountAction(_prev: AccountState, formData: FormData): Promise<AccountState> {
  if (String(formData.get("confirm") ?? "") !== "delete") {
    return { error: "Tick the box to confirm you want to delete everything." };
  }

  const supabase = await createServerSupabase();
  if (!supabase) return { error: "Account deletion needs Supabase to be configured." };

  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: "Please sign in again, then try once more." };

  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    console.error("delete_my_account failed", error.message);
    return {
      error: "We could not delete your account. Use the contact link on the About page and we will finish it for you.",
    };
  }

  await supabase.auth.signOut().catch(() => undefined);
  revalidatePath("/", "layout");
  redirect("/?deleted=1");
}
