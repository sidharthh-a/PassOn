import { ImageResponse } from "next/og";

export const alt = "PassOn KTR — pass on your spare ticket around Kattankulathur";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Site-wide share card. Kept to the black-and-white ticket language. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#111111",
          color: "#ffffff",
          padding: "72px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px", fontSize: 26, opacity: 0.7 }}>
          <div
            style={{
              width: 18,
              height: 18,
              borderRadius: 999,
              background: "#ffffff",
              display: "flex",
            }}
          />
          Around Kattankulathur, Chennai
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "56px" }}>
          <div
            style={{
              width: 190,
              height: 190,
              borderRadius: 999,
              background: "#ffffff",
              color: "#111111",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 120,
              lineHeight: 1,
            }}
          >
            →
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 92, fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1.05 }}>
              PassOn KTR
            </div>
            <div style={{ marginTop: 20, fontSize: 34, opacity: 0.75, maxWidth: 760 }}>
              Spare train, bus, movie and event passes, passed on between students.
            </div>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, opacity: 0.55 }}>
          <span>No middlemen. No booking fees.</span>
          <span>passon-ktr.vercel.app</span>
        </div>
      </div>
    ),
    size,
  );
}
