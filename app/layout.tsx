import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BottomNav, SiteFooter } from "@/components/bottom-nav";
import { SiteHeader } from "@/components/site-header";
import { getCurrentUser } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/supabase/config";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "PassOn KTR — pass on your spare ticket",
    template: "%s · PassOn KTR",
  },
  description:
    "Buy and sell spare train, bus, movie and event passes around Kattankulathur. Post in a minute, contact the seller on WhatsApp, meet safely on campus.",
  applicationName: "PassOn KTR",
  openGraph: {
    title: "PassOn KTR",
    description: "The spare-ticket noticeboard for students around Kattankulathur, Chennai.",
    siteName: "PassOn KTR",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f5f0" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1110" },
  ],
};

// Applied before first paint so dark mode never flashes.
const themeScript = `(function(){try{var s=localStorage.getItem("passon-theme");var d=s?s==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;if(d)document.documentElement.classList.add("dark");}catch(e){}})();`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only rounded-lg bg-brand px-4 py-2 font-semibold text-brand-ink focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50"
        >
          Skip to content
        </a>
        <SiteHeader userEmail={user?.email ?? null} />
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter />
        <BottomNav />
      </body>
    </html>
  );
}
