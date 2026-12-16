/**
 * Popular places for the From/To suggestions. Both fields stay free text —
 * these lists only power autocomplete and the quick-select chips.
 */
export const TRAIN_STATIONS = [
  "Thiruvananthapuram Central",
  "Kollam",
  "Kottayam",
  "Ernakulam Jn",
  "Thrissur",
  "Palakkad",
  "Kozhikode",
  "Kannur",
  "Chennai Central",
  "Chennai Egmore",
  "Tambaram",
  "Chengalpattu",
  "Kattankulathur",
] as const;

export const BUS_STOPS = [
  "Koyambedu (CMBT)",
  "Kozhikode",
  "Ernakulam (Vyttila)",
  "Thrissur",
  "Thiruvananthapuram",
] as const;

/** Quick-select routes; the swap button reverses any pair. */
export const POPULAR_ROUTES: Record<"train" | "bus", { from: string; to: string }[]> = {
  train: [
    { from: "Ernakulam Jn", to: "Chennai Central" },
    { from: "Thiruvananthapuram Central", to: "Chennai Central" },
    { from: "Kollam", to: "Chennai Egmore" },
    { from: "Kozhikode", to: "Chennai Central" },
  ],
  bus: [
    { from: "Ernakulam (Vyttila)", to: "Koyambedu (CMBT)" },
    { from: "Kozhikode", to: "Koyambedu (CMBT)" },
    { from: "Thrissur", to: "Koyambedu (CMBT)" },
    { from: "Thiruvananthapuram", to: "Koyambedu (CMBT)" },
  ],
};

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

export function placesFor(category: string): readonly string[] {
  return category === "train" ? TRAIN_STATIONS : BUS_STOPS;
}

export function usesFromTo(category: string): category is "train" | "bus" {
  return category === "train" || category === "bus";
}
