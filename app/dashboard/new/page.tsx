import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ListingForm } from "@/components/listing-form";
import { SafetyBanner } from "@/components/safety-banner";
import { createListingAction } from "@/lib/actions/listings";
import { getCurrentUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Post a pass" };

export const dynamic = "force-dynamic";

export default async function NewListingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/new");

  return (
    <div className="shell max-w-2xl space-y-5 py-8 pb-16">
      <header>
        <Link href="/dashboard" className="btn-ghost -ml-2 text-xs">
          ← Back to dashboard
        </Link>
        <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">Post a pass</h1>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Say what it is and when it is. Your number stays hidden — buyers only get a WhatsApp link after
          they sign in.
        </p>
      </header>

      {!isSupabaseConfigured() ? (
        <p className="rounded-xl border border-accent/40 bg-accent-soft p-3 text-sm">
          Supabase is not connected yet, so listings cannot be saved. See the README to finish setup.
        </p>
      ) : (
        <div className="card p-5 sm:p-7">
          <ListingForm action={createListingAction} submitLabel="Post listing" />
        </div>
      )}

      <SafetyBanner />
    </div>
  );
}
