import { attemptPasswordUpdate } from "@/lib/auth/password";
import { flowResponse } from "@/lib/rate-limit/http";

export const dynamic = "force-dynamic";

/** Saves a new password for the account in the recovery session. */
export async function POST(request: Request) {
  const formData = await request.formData();
  return flowResponse(await attemptPasswordUpdate(formData));
}
