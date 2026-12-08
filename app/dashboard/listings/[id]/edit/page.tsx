import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ListingForm } from "@/components/listing-form";
import { updateListingAction } from "@/lib/actions/listings";
import { getListingById, getMyListingWhatsapp } from "@/lib/listings";
import { getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Edit listing" };

export const dynamic = "force-dynamic";

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/dashboard/listings/${id}/edit`);

  const listing = await getListingById(id);
  if (!listing || listing.seller_id !== user.id) notFound();

  const whatsapp = await getMyListingWhatsapp(id);

  return (
    <div className="shell max-w-2xl space-y-5 py-8 pb-16">
      <header>
        <Link href="/dashboard" className="btn-ghost -ml-2 text-xs">
          ← Back to dashboard
        </Link>
        <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">Edit listing</h1>
        <p className="mt-1 text-sm text-muted">
          Buyers see changes immediately. Re-enter your number only if it has changed.
        </p>
      </header>

      <div className="card p-5 sm:p-7">
        <ListingForm
          action={updateListingAction}
          submitLabel="Save changes"
          listing={{ ...listing, whatsapp: whatsapp ?? "" }}
        />
      </div>
    </div>
  );
}
