/** Re-runs on each navigation, so every page fades in under 300 ms. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
