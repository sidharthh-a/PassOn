import { NextResponse } from "next/server";
import { timed } from "@/lib/perf";
import { createServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Who is signed in, for the header only. Kept out of the page render so
 * static pages never read cookies. Returns just the email, nothing else.
 */
export async function GET() {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ email: null }, { headers: { "Cache-Control": "no-store" } });
  }

  try {
    const { data } = await timed("api.me.getUser", () => supabase.auth.getUser());
    return NextResponse.json(
      { email: data.user?.email ?? null },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ email: null }, { headers: { "Cache-Control": "no-store" } });
  }
}
