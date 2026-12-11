import { attemptResetRequest } from "@/lib/auth/password";
import { flowResponse } from "@/lib/rate-limit/http";

export const dynamic = "force-dynamic";

/** Asks Supabase to email a password recovery link. */
export async function POST(request: Request) {
  const formData = await request.formData();
  return flowResponse(await attemptResetRequest(formData));
}
