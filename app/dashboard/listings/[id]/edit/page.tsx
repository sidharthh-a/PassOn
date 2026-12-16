import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeftIcon } from "@/components/icons";
import { ListingForm } from "@/components/listing-form";
import { updateListingAction } from "@/lib/actions/listings";
import { getListingById, getMyListingWhatsapp, getRouteSuggestions } from "@/lib/listings";
import { getCurrentUser } from "@/lib/supabase/server";
import { whatsappForInput } from "@/lib/validation";

export const metadata: Metadata = { title: "Edit listing" };

export const dynamic = "force-dynamic";

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/dashboard/listings/${id}/edit`);

  const listing = await getListingById(id);
  if (!listing || listing.seller_id !== user.id) notFound();

  const [whatsapp, placeSuggestions] = await Promise.all([getMyListingWhatsapp(id), getRouteSuggestions()]);

  return (
    <div className="shell max-w-xl space-y-6 py-10 pb-16">
      <header>
        <Link href="/dashboard" className="inline-flex min-h-10 items-center gap-1.5 text-xs text-muted hover:text-ink">
          <ArrowLeftIcon className="size-3.5" aria-hidden />
          Back to dashboard
        </Link>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.02em]">Edit listing</h1>
        <p className="mt-2 text-sm text-muted">
          Buyers see changes immediately. Re-enter your number only if it has changed.
        </p>
      </header>

      <div className="rounded-3xl border border-line p-5 sm:p-7">
        <ListingForm
          action={updateListingAction}
          submitLabel="Save changes"
          listing={{ ...listing, whatsapp: whatsapp ? whatsappForInput(whatsapp) : "" }}
          placeSuggestions={placeSuggestions}
        />
      </div>
    </div>
  );
}
