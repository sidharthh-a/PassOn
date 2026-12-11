"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

/**
 * Last-resort boundary. It replaces the root layout when that layout itself
 * fails, so it brings its own html/body and inline styles.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
          background: "#ffffff",
          color: "#111111",
          padding: "24px",
        }}
      >
        <main style={{ maxWidth: "26rem", textAlign: "center" }}>
          <p style={{ fontSize: "12px", letterSpacing: "0.14em", textTransform: "uppercase", opacity: 0.6 }}>
            PassOn KTR
          </p>
          <h1 style={{ fontSize: "1.6rem", margin: "12px 0 0", letterSpacing: "-0.02em" }}>
            The site hit a problem
          </h1>
          <p style={{ marginTop: "10px", lineHeight: 1.6, opacity: 0.7, fontSize: "14px" }}>
            This page could not load. Try again. If it keeps happening, come back in a few minutes.
          </p>
          <p style={{ marginTop: "8px", fontSize: "12px", opacity: 0.5 }}>
            Reference: {error.digest ?? "unknown"}
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: "20px",
              minHeight: "44px",
              padding: "0 20px",
              borderRadius: "999px",
              border: "1px solid #111111",
              background: "#111111",
              color: "#ffffff",
              fontSize: "14px",
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
