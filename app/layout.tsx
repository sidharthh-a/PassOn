import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Inter } from "next/font/google";
import "./globals.css";
import { BottomNav, SiteFooter } from "@/components/bottom-nav";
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
    default: "PassOn KTR — pass on your spare ticket",
    template: "%s · PassOn KTR",
  },
  description:
    "Buy and sell spare train and bus tickets on Kerala ↔ Chennai routes, plus movie and event passes around Kattankulathur. Post in a minute, contact the seller on WhatsApp, meet safely.",
  applicationName: "PassOn KTR",
  openGraph: {
    title: "PassOn KTR",
    description: "The spare-ticket noticeboard for students on Kerala ↔ Chennai routes and around Kattankulathur.",
    siteName: "PassOn KTR",
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PassOn KTR",
    description: "Spare train and bus tickets on Kerala ↔ Chennai routes, plus movie and event passes around KTR.",
  },
  appleWebApp: {
    capable: true,
    title: "PassOn KTR",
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
        <a
          href="#main"
          className="sr-only rounded-full bg-solid px-4 py-2 font-medium text-solid-ink focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="flex-1 pb-24 md:pb-0">
          {children}
        </main>
        <SiteFooter />
        <BottomNav />
        <Analytics />
      </body>
    </html>
  );
}
