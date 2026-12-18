import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeftIcon } from "@/components/icons";
import { ListingForm } from "@/components/listing-form";
import { updateListingAction } from "@/lib/actions/listings";
import { getMyListingForEdit, getMyListingWhatsapp, getRouteSuggestions } from "@/lib/listings";
import { buildMetadata } from "@/lib/metadata";
import { getCurrentUser } from "@/lib/supabase/server";
import { whatsappForInput } from "@/lib/validation";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return buildMetadata({
    title: "Edit listing",
    description: "Change the details of one of your PassOn listings.",
    path: `/dashboard/listings/${id}/edit`,
  });
}

export const dynamic = "force-dynamic";

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/dashboard/listings/${id}/edit`);

  // Ownership is part of the listing query; the other two reads run alongside it.
  const [listing, whatsapp, placeSuggestions] = await Promise.all([
    getMyListingForEdit(id),
    getMyListingWhatsapp(id),
    getRouteSuggestions(),
  ]);
  if (!listing) notFound();

  return (
    <div className="shell max-w-xl space-y-6 page-pad">
      <header>
        <Link href="/dashboard" className="inline-flex min-h-11 items-center gap-1.5 text-xs text-muted hover:text-ink">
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
