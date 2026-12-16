import Link from "next/link";
import { redirect } from "next/navigation";
import { ListingForm } from "@/components/listing-form";
import { SafetyBanner } from "@/components/safety-banner";
import { ArrowLeftIcon } from "@/components/icons";
import { createListingAction } from "@/lib/actions/listings";
import { getRouteSuggestions } from "@/lib/listings";
import { buildMetadata } from "@/lib/metadata";
import { getCurrentUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata = buildMetadata({
  title: "Post a pass",
  description: "Post a spare train, bus, movie or event pass for other students to find.",
  path: "/dashboard/new",
});

export const dynamic = "force-dynamic";

export default async function NewListingPage() {
  // Cached suggestions do not depend on the user; fetch both at once.
  const [user, placeSuggestions] = await Promise.all([getCurrentUser(), getRouteSuggestions()]);
  if (!user) redirect("/login?next=/dashboard/new");

  return (
    <div className="shell max-w-xl space-y-6 page-pad">
      <header>
        <Link href="/dashboard" className="inline-flex min-h-11 items-center gap-1.5 text-xs text-muted hover:text-ink">
          <ArrowLeftIcon className="size-3.5" aria-hidden />
          Back to dashboard
        </Link>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.02em]">Post a pass</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Say what it is and when it is. Your number stays hidden — buyers only get a WhatsApp link after
          they sign in.
        </p>
      </header>

      {!isSupabaseConfigured() ? (
        <p className="notice">
          Supabase is not connected yet, so listings cannot be saved. See the README to finish setup.
        </p>
      ) : (
        <div className="rounded-3xl border border-line p-5 sm:p-7">
          <ListingForm action={createListingAction} submitLabel="Post pass" placeSuggestions={placeSuggestions} />
        </div>
      )}

      <SafetyBanner />
    </div>
  );
}
