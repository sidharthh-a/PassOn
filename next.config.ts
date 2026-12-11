import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Content-Security-Policy. It ran in report-only mode on the hardening preview
 * first, every page was checked with the console open, and the only report was
 * Vercel's own preview toolbar frame (vercel.live). It is now enforced, with
 * that frame allowed so previews keep their toolbar.
 *
 * Why not a nonce: Next.js only adds a nonce when the policy header is built
 * per request in middleware, which forces every route (including static pages
 * such as /privacy and /about) to render dynamically. That trade is not worth
 * it here; 'unsafe-inline' stays and every other source is locked down.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  // vercel.live is Vercel's own preview toolbar; it is only injected on
  // preview deployments, never on production.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://va.vercel-scripts.com https://vercel.live`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  [
    "connect-src 'self'",
    "https://*.supabase.co",
    "wss://*.supabase.co",
    "https://*.ingest.sentry.io",
    "https://*.ingest.us.sentry.io",
    "https://vitals.vercel-insights.com",
    "https://va.vercel-scripts.com",
    "https://vercel.live",
    isDev ? "ws://localhost:3000 http://localhost:3000" : "",
  ]
    .filter(Boolean)
    .join(" "),
  "media-src 'self'",
  "frame-src 'self' https://accounts.google.com https://vercel.live",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Keep the repository free of auto-generated agent instruction files.
  agentRules: false,
  experimental: { agentUpgrade: false },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
