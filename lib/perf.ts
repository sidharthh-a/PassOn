import { appendFileSync } from "node:fs";

/**
 * Server timing helper. Off unless PERF_LOG=1 is set in the environment, so
 * production builds stay quiet. Each wrapped query or auth check appends one
 * line to PERF_LOG_FILE (default .logs/perf-server.log):
 *
 *   [perf] db.feed 142.3ms
 */
const ENABLED = process.env.PERF_LOG === "1";
const FILE = process.env.PERF_LOG_FILE ?? ".logs/perf-server.log";

/** Accepts Promises and Promise-like query builders (PostgREST builders are thenables). */
export async function timed<T>(label: string, fn: () => PromiseLike<T>): Promise<T> {
  if (!ENABLED) return await fn();
  const start = performance.now();
  try {
    return await fn();
  } finally {
    try {
      appendFileSync(FILE, `[perf] ${label} ${(performance.now() - start).toFixed(1)}ms\n`);
    } catch {
      // Never let timing break a request.
    }
  }
}
