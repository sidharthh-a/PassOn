import Link from "next/link";
import { TicketIcon } from "@/components/icons";

export default function NotFound() {
  return (
    <div className="shell flex min-h-[60vh] max-w-md flex-col items-center justify-center py-16 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-brand-soft text-brand">
        <TicketIcon className="size-7" aria-hidden />
      </span>
      <h1 className="mt-4 text-2xl font-black tracking-tight">This pass is gone</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        The listing may have been sold, deleted, or expired after its travel date. The rest of the board is
        still here.
      </p>
      <Link href="/browse" className="btn-primary mt-5">
        Browse live passes
      </Link>
    </div>
  );
}
