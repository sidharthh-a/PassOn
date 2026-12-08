/**
 * Shown until the Supabase keys are in place, so a fresh clone still renders
 * something useful instead of an error page.
 */
export function SetupNotice() {
  return (
    <div className="rounded-2xl border border-accent/40 bg-accent-soft p-4 text-sm leading-relaxed">
      <p className="font-semibold">Database not connected yet</p>
      <p className="mt-1 text-ink/80">
        Copy <code className="rounded bg-surface/70 px-1 py-0.5 text-xs">.env.example</code> to{" "}
        <code className="rounded bg-surface/70 px-1 py-0.5 text-xs">.env.local</code>, add your Supabase
        project URL and anon key, run <code className="rounded bg-surface/70 px-1 py-0.5 text-xs">supabase/schema.sql</code>{" "}
        in the SQL editor, then restart the dev server.
      </p>
    </div>
  );
}
