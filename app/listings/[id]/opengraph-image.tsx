import { ImageResponse } from "next/og";
import { CATEGORY_META, formatEventDate, formatPrice } from "@/lib/format";
import { getListingById } from "@/lib/listings";

export const alt = "A spare pass on PassOn KTR";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Share card for one pass. Falls back to a plain card when it is gone. */
export default async function ListingOpengraphImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const listing = await getListingById(id);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#ffffff",
          color: "#111111",
          padding: "64px 72px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, opacity: 0.6 }}>
          <span>{listing ? CATEGORY_META[listing.category].label.toUpperCase() : "PASSON KTR"}</span>
          <span>{listing && listing.status === "sold" ? "SOLD" : "KATTANKULATHUR"}</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 68, fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1.1 }}>
            {listing ? listing.title.slice(0, 70) : "This pass is gone"}
          </div>
          <div style={{ marginTop: 22, fontSize: 34, opacity: 0.65 }}>
            {listing ? listing.route : "Browse the live board"}
          </div>
          <div style={{ marginTop: 26, fontSize: 30, opacity: 0.8 }}>
            {listing ? `${formatEventDate(listing.event_at)} · ${formatPrice(listing.price)}` : ""}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "2px solid #e5e5e8",
            paddingTop: 26,
            fontSize: 24,
            opacity: 0.6,
          }}
        >
          <span>Contact the seller on WhatsApp · signed-in students only</span>
          <span>PassOn KTR</span>
        </div>
      </div>
    ),
    size,
  );
}
