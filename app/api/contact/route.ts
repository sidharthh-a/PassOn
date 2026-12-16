import { NextResponse } from "next/server";
import { isUuid } from "@/lib/validation";
import { rateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { rateLimitResponse } from "@/lib/rate-limit/http";
import { timed } from "@/lib/perf";
import { createServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * WhatsApp numbers are hidden from every client by Postgres column grants.
 * This route is the only way a signed-in buyer can get one, and the number
 * never travels through a page payload.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const listingId = body && typeof body.listingId === "string" ? body.listingId : "";

  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json(
      { error: "Contacting sellers is unavailable until the site is connected." },
      { status: 503 },
    );
  }
  if (!isUuid(listingId)) {
    return NextResponse.json({ error: "That listing could not be found." }, { status: 400 });
  }

  const { data: userData } = await timed("contact.getUser", () => supabase.auth.getUser());
  if (!userData.user) {
    return NextResponse.json({ error: "Please sign in to contact the seller." }, { status: 401 });
  }

  // One account must not be able to walk the board and collect numbers.
  const attempt = await timed("contact.rateLimit", () =>
    rateLimit("contact-seller", userData.user.id, 30, 3600, { failClosed: true }),
  );
  if (!attempt.ok) {
    return rateLimitResponse(rateLimitMessage(attempt), attempt.retryAfterSeconds);
  }

  const { data, error } = await timed("contact.rpc", () =>
    supabase.rpc("get_seller_contact", { p_listing_id: listingId }),
  );
  if (error) {
    // 42501 is the function's "Login required" errcode.
    if (error.code === "42501") {
      return NextResponse.json({ error: "Please sign in to contact the seller." }, { status: 401 });
    }
    return NextResponse.json({ error: "This listing is no longer available." }, { status: 404 });
  }

  const row = Array.isArray(data) ? data[0] : data;
  const whatsapp = row?.whatsapp as string | undefined;
  if (!whatsapp) {
    return NextResponse.json({ error: "This listing is no longer available." }, { status: 404 });
  }

  const title = (row?.title as string | undefined) ?? "your listing";
  const message = `Hi! I found your listing "${title}" on PassOn. Is it still available?`;
  return NextResponse.json(
    { url: `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}` },
    { headers: { "Cache-Control": "no-store" } },
  );
}
