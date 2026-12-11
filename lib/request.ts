import { cookies, headers } from "next/headers";
import { RETRY_AFTER_COOKIE } from "./auth/next";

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

/**
 * Server actions cannot set response headers directly, so the wait travels in
 * a two-minute cookie. proxy.ts copies it to Retry-After and deletes it.
 */
export async function setRetryAfter(seconds: number): Promise<void> {
  try {
    const store = await cookies();
    store.set(RETRY_AFTER_COOKIE, String(Math.max(1, Math.ceil(seconds))), {
      maxAge: 120,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });
  } catch {
    // A Server Component cannot set cookies; the message still says the wait.
  }
}
