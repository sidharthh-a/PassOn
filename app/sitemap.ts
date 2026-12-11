import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { siteUrl } from "@/lib/supabase/config";

export const revalidate = 3600;

const STATIC_ROUTES: { path: string; priority: number }[] = [
  { path: "", priority: 1 },
  { path: "/browse", priority: 0.9 },
  { path: "/safety", priority: 0.5 },
  { path: "/about", priority: 0.4 },
  { path: "/terms", priority: 0.2 },
  { path: "/privacy", priority: 0.2 },
];

/**
 * Live passes come from a cookie-less client: sitemap runs outside a request,
 * and only public columns are needed.
 */
async function liveListingIds(): Promise<string[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];

  try {
    const supabase = createClient(url, key, { auth: { persistSession: false } });
    const { data } = await supabase
      .from("listings")
      .select("id,updated_at")
      .eq("status", "active")
      .gte("event_at", new Date().toISOString())
      .order("event_at", { ascending: true })
      .limit(500);
    return (data ?? []).map((row) => row.id as string);
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${base}${route.path}`,
    lastModified: now,
    changeFrequency: route.path === "/browse" ? "hourly" : "monthly",
    priority: route.priority,
  }));

  const listingEntries: MetadataRoute.Sitemap = (await liveListingIds()).map((id) => ({
    url: `${base}/listings/${id}`,
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.7,
  }));

  return [...staticEntries, ...listingEntries];
}
