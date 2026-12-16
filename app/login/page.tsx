import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { Logo } from "@/components/logo";
import { buildMetadata } from "@/lib/metadata";
import { getCurrentUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata = buildMetadata({
  title: "Sign in",
  description: "Sign in to PassOn with your email and password, or with Google.",
  path: "/login",
});

export const dynamic = "force-dynamic";

const ERROR_TEXT: Record<string, string> = {
  "not-configured": "Sign-in is unavailable until Supabase is connected.",
  "oauth-unavailable":
    "Google sign-in is not switched on yet. The site owner must add the Google provider in Supabase. Use your email and password instead.",
  "oauth-failed": "That sign-in did not finish. Please try again.",
  "link-failed": "That sign-in did not finish. Please try again.",
  "link-expired": "That sign-in did not finish. Please try again.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const next = params.next?.startsWith("/") && !params.next.startsWith("//") ? params.next : "/dashboard";
  const user = await getCurrentUser();
  if (user) redirect(next);

  const error = params.error ? (ERROR_TEXT[params.error] ?? ERROR_TEXT["oauth-failed"]) : undefined;

  return (
    <div className="flex min-h-[75vh] items-center justify-center px-5 pt-2 pb-[calc(var(--nav-space)+1rem)] sm:pt-[var(--page-top)] md:pb-[var(--page-bottom)]">
      <div className="w-full max-w-sm">
        <div className="mb-3 text-center sm:mb-7">
          <Logo size={44} className="mx-auto" />
          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] sm:mt-4">Sign in to PassOn</h1>
          <p className="mt-2 text-sm leading-snug text-muted sm:leading-relaxed">
            You need an account to contact a seller, post a pass, or report a listing. Browsing stays open to
            everyone. Your name comes from your email address, and you can change it later.
          </p>
        </div>

        <div className="rounded-3xl border border-line p-4 sm:p-6">
          {isSupabaseConfigured() ? (
            <LoginForm next={next} error={error} />
          ) : (
            <p className="notice">
              Sign-in is disabled because Supabase is not connected yet. Add your keys to{" "}
              <code className="text-xs">.env.local</code> and restart the dev server.
            </p>
          )}
        </div>

        <p className="mt-6 text-center text-xs leading-relaxed text-muted">
          By signing in you agree to the{" "}
          <Link href="/terms" className="link">
            terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="link">
            privacy policy
          </Link>
          . We never show your number publicly.
        </p>
      </div>
    </div>
  );
}
