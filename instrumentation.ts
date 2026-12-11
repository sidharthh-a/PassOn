import * as Sentry from "@sentry/nextjs";

/**
 * Error monitoring is opt-in: without SENTRY_DSN nothing is initialised and
 * nothing is sent. Add the DSN in Vercel to switch it on.
 */
export async function register() {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;

  Sentry.init({
    dsn,
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    tracesSampleRate: 0.1,
  });
}

/** Reports server errors that escape a route or action. */
export const onRequestError = Sentry.captureRequestError;
