import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { ResetPasswordForm } from "@/components/reset-password-form";
import { buildMetadata } from "@/lib/metadata";
import { getCurrentUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  ...buildMetadata({
    title: "Set a new password",
    description: "Choose a new password for your PassOn account.",
    path: "/reset-password",
  }),
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const configured = isSupabaseConfigured();
  const { error } = await searchParams;
  const user = configured ? await getCurrentUser() : null;
  // A used or broken recovery link arrives with error=link and no fresh session.
  const expired = Boolean(error) || !user;

  return (
    <div className="flex min-h-[75vh] items-center justify-center px-5 pt-2 pb-[calc(var(--nav-space)+1rem)] sm:pt-[var(--page-top)] md:pb-[var(--page-bottom)]">
      <div className="w-full max-w-sm">
        <div className="mb-3 text-center sm:mb-7">
          <Logo size={44} className="mx-auto" />
          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] sm:mt-4">Set a new password</h1>
          <p className="mt-2 text-sm leading-snug text-muted sm:leading-relaxed">
            {expired
              ? "Use the link from the email to open this page."
              : `You are signed in as ${user?.email}. Choose a new password for this account.`}
          </p>
        </div>

        <div className="rounded-3xl border border-line p-4 sm:p-6">
          {!configured ? (
            <p className="notice">Password reset is disabled because Supabase is not connected yet.</p>
          ) : expired ? (
            <div className="space-y-3 text-center">
              <p className="text-sm leading-relaxed text-ink">
                This link has expired or was already used. Request a new link and open it on this device.
              </p>
              <Link href="/forgot-password" className="btn-primary min-h-12 w-full">
                Request a new link
              </Link>
            </div>
          ) : (
            <ResetPasswordForm />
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
