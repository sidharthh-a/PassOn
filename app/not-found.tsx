import Link from "next/link";
import { TicketIcon } from "@/components/icons";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-md flex-col items-center justify-center px-5 py-16 text-center">
      <span className="grid size-20 place-items-center rounded-full bg-lavender text-lavender-ink">
        <TicketIcon className="size-8" aria-hidden />
      </span>
      <h1 className="mt-5 text-2xl font-semibold tracking-[-0.02em]">This pass is gone</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        The listing may have been sold, deleted, or expired after its travel date. The rest of the board is
        still here.
      </p>
      <Link href="/browse" className="btn-primary mt-6">
        Browse live passes
      </Link>
    </div>
  );
}
