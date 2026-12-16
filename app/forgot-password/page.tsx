import Link from "next/link";
import { ForgotPasswordForm } from "@/components/forgot-password-form";
import { Logo } from "@/components/logo";
import { buildMetadata } from "@/lib/metadata";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata = buildMetadata({
  title: "Forgot password",
  description: "Ask for a link to set a new password for your PassOn account.",
  path: "/forgot-password",
});

export const dynamic = "force-dynamic";

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-[75vh] items-center justify-center px-5 pt-[var(--page-top)] pb-[var(--page-bottom)]">
      <div className="w-full max-w-sm">
        <div className="mb-7 text-center">
          <Logo size={44} className="mx-auto" />
          <h1 className="mt-4 text-2xl font-semibold tracking-[-0.02em]">Forgot your password?</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Type the email you signed up with. We send a link that lets you set a new password. This also works if you
            first signed in with Google.
          </p>
        </div>

        <div className="rounded-3xl border border-line p-5 sm:p-6">
          {isSupabaseConfigured() ? (
            <ForgotPasswordForm />
          ) : (
            <p className="notice">Password reset is disabled because Supabase is not connected yet.</p>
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
