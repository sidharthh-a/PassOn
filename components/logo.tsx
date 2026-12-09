/**
 * PassOn mark: a spare ticket inside a solid disk.
 * The disk and the drawing use the theme solid colour, so the logo flips
 * in dark mode and stays black and white in both themes.
 */
export function Logo({ size = 36, className = "" }: { size?: number; className?: string }) {
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full bg-solid text-solid-ink ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 24 24"
        width={Math.round(size * 0.68)}
        height={Math.round(size * 0.68)}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5.5 6.5H18.5A2 2 0 0 1 20.5 8.5V10A2 2 0 0 0 20.5 14V15.5A2 2 0 0 1 18.5 17.5H5.5A2 2 0 0 1 3.5 15.5V14A2 2 0 0 1 3.5 10V8.5A2 2 0 0 1 5.5 6.5Z" />
        <path d="M8.5 12h6.5" />
        <path d="m13.2 10.2 1.8 1.8-1.8 1.8" />
      </svg>
    </span>
  );
}
