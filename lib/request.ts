import { headers } from "next/headers";

/**
 * Best-effort client address on Vercel. The platform sets x-forwarded-for and
 * strips client-supplied values, so the first entry is the real one.
 */
export async function clientIp(): Promise<string> {
  const store = await headers();
  const forwarded = store.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return store.get("x-real-ip")?.trim() || "unknown";
}
