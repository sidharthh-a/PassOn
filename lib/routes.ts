/**
 * Route helpers. From/To stay free text — suggestions come from live listings
 * (see getRouteSuggestions in lib/listings.ts), not from a hardcoded list.
 */
export function joinRoute(from: string, to: string): string {
  return `${from.trim()} → ${to.trim()}`;
}

/** Splits a stored "From → To" route back into its two halves for editing. */
export function splitRoute(route: string): { from: string; to: string } | null {
  const parts = route.split(/\s*(?:→|->|↔)\s*/);
  if (parts.length !== 2) return null;
  const [from, to] = parts.map((part) => part.trim());
  if (!from || !to) return null;
  return { from, to };
}

export function usesFromTo(category: string): category is "train" | "bus" {
  return category === "train" || category === "bus";
}
