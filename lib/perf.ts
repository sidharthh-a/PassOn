/**
 * Server timing helper. Off unless PERF_LOG=1 is set in the environment, so
 * production builds stay quiet. Logs one line per wrapped query or auth check:
 *
 *   [perf] db.feed 142.3ms
 */
const ENABLED = process.env.PERF_LOG === "1";

/** Accepts Promises and Promise-like query builders (PostgREST builders are thenables). */
export async function timed<T>(label: string, fn: () => PromiseLike<T>): Promise<T> {
  if (!ENABLED) return await fn();
  const start = performance.now();
  try {
    return await fn();
  } finally {
    console.log(`[perf] ${label} ${(performance.now() - start).toFixed(1)}ms`);
  }
}
