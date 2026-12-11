import { NextResponse } from "next/server";
import type { FlowResult } from "@/lib/auth/password";

/**
 * A blocked attempt answers with a real 429 and Retry-After on this reply, not
 * a later page load. The body keeps the friendly message the form already shows.
 */
export function rateLimitResponse(error: string, retryAfterSeconds: number): NextResponse {
  const seconds = Math.max(1, Math.ceil(retryAfterSeconds));
  return NextResponse.json(
    { error, retryAfterSeconds: seconds },
    {
      status: 429,
      headers: {
        "Retry-After": String(seconds),
        "Cache-Control": "no-store",
      },
    },
  );
}

/** Turns a flow result into the JSON reply the form expects. */
export function flowResponse(result: FlowResult): NextResponse {
  if (result.retryAfterSeconds) {
    const error = typeof result.state.error === "string" ? result.state.error : "Too many attempts.";
    return rateLimitResponse(error, result.retryAfterSeconds);
  }

  // Flat state plus an optional destination, so the form can drop it straight
  // into its state object.
  return NextResponse.json(
    { ...result.state, redirectTo: result.redirectTo },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
