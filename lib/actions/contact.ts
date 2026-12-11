"use server";

import { isUuid } from "@/lib/validation";
import { rateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { setRetryAfter } from "@/lib/request";
import { createServerSupabase } from "@/lib/supabase/server";

/**
 * WhatsApp numbers are hidden from every client by Postgres column grants.
 * This action is the only way a signed-in buyer can get one, and the number
 * never travels through a page payload.
 */
export async function getSellerContactAction(
  listingId: string,
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const supabase = await createServerSupabase();
  if (!supabase) return { ok: false, error: "Contacting sellers is unavailable until the site is connected." };
  if (!isUuid(listingId)) return { ok: false, error: "That listing could not be found." };

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { ok: false, error: "Please sign in to contact the seller." };

  // One account must not be able to walk the board and collect numbers.
  const attempt = await rateLimit("contact-seller", userData.user.id, 30, 3600, { failClosed: true });
  if (!attempt.ok) {
    await setRetryAfter(attempt.retryAfterSeconds);
    return { ok: false, error: rateLimitMessage(attempt) };
  }

  const { data, error } = await supabase.rpc("get_seller_contact", { p_listing_id: listingId });
  if (error) {
    // 42501 is the function's "Login required" errcode.
    if (error.code === "42501") return { ok: false, error: "Please sign in to contact the seller." };
    return { ok: false, error: "This listing is no longer available." };
  }

  const row = Array.isArray(data) ? data[0] : data;
  const whatsapp = row?.whatsapp as string | undefined;
  if (!whatsapp) return { ok: false, error: "This listing is no longer available." };

  const title = (row?.title as string | undefined) ?? "your listing";
  const message = `Hi! I found your listing "${title}" on PassOn KTR. Is it still available?`;
  return { ok: true, url: `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}` };
}
