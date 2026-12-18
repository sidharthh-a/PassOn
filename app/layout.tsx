import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Inter } from "next/font/google";
import "./globals.css";
import { BottomNav, SiteFooter } from "@/components/bottom-nav";
import { PerfMarks } from "@/components/perf-marks";
import { RouteProgress } from "@/components/route-progress";
import { SiteHeader } from "@/components/site-header";
import { siteUrl } from "@/lib/supabase/config";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "PassOn — pass on your spare ticket",
    template: "%s · PassOn",
  },
  description:
    "A noticeboard for students to pass on spare train, bus, movie and event tickets. Post in a minute, contact the seller on WhatsApp, meet safely.",
  applicationName: "PassOn",
  openGraph: {
    title: "PassOn",
    description: "A noticeboard for students to pass on spare tickets.",
    siteName: "PassOn",
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PassOn",
    description: "Spare train, bus, movie and event passes, passed on between students.",
  },
  appleWebApp: {
    capable: true,
    title: "PassOn",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0f0f10" },
  ],
};

// Applied before first paint so dark mode never flashes.
const themeScript = `(function(){try{var s=localStorage.getItem("passon-theme");var d=s?s==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;if(d)document.documentElement.classList.add("dark");}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <RouteProgress />
        <PerfMarks />
        <a
          href="#main"
          className="sr-only rounded-full bg-solid px-4 py-2 font-medium text-solid-ink focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="flex-1 pb-[var(--nav-space)] md:pb-0">
          {children}
        </main>
        <SiteFooter />
        <BottomNav />
        <Analytics />
      </body>
    </html>
  );
}
