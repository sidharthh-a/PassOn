import Link from "next/link";
import { Logo } from "@/components/logo";
import { ResetPasswordForm } from "@/components/reset-password-form";
import { buildMetadata } from "@/lib/metadata";
import { getCurrentUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata = buildMetadata({
  title: "Set a new password",
  description: "Choose a new password for your PassOn account.",
  path: "/reset-password",
});

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage() {
  const configured = isSupabaseConfigured();
  const user = configured ? await getCurrentUser() : null;

  return (
    <div className="flex min-h-[75vh] items-center justify-center px-5 pt-[var(--page-top)] pb-[var(--page-bottom)]">
      <div className="w-full max-w-sm">
        <div className="mb-7 text-center">
          <Logo size={44} className="mx-auto" />
          <h1 className="mt-4 text-2xl font-semibold tracking-[-0.02em]">Set a new password</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {user ? `You are signed in as ${user.email}. Choose a password for this account.` : "Use the link from the email to open this page."}
          </p>
        </div>

        <div className="rounded-3xl border border-line p-5 sm:p-6">
          {user ? (
            <ResetPasswordForm />
          ) : (
            <div className="space-y-3 text-center">
              <p className="text-sm leading-relaxed text-ink">
                This link has expired or was already used. Ask for a new one and open it on this device.
              </p>
              <Link href="/forgot-password" className="btn-primary min-h-12 w-full">
                Send a new link
              </Link>
            </div>
          )}
        </div>

        <p className="mt-6 text-center text-sm">
          <Link href="/login" className="link">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
