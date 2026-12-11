import { attemptPasswordAuth } from "@/lib/auth/password";
import { flowResponse } from "@/lib/rate-limit/http";

export const dynamic = "force-dynamic";

/** Sign in or create an account with email and password. */
export async function POST(request: Request) {
  const formData = await request.formData();
  return flowResponse(await attemptPasswordAuth(formData));
}
