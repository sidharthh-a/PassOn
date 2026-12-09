import type { Category } from "./types";

const TIME_ZONE = "Asia/Kolkata";

export const CATEGORY_META: Record<Category, { label: string; plural: string; blurb: string; emoji: string }> = {
  train: {
    label: "Train",
    plural: "Train tickets",
    blurb: "Confirmed or waitlisted seats, mostly KTR → Chennai / Egmore / Tambaram.",
    emoji: "🚆",
  },
  bus: {
    label: "Bus",
    plural: "Bus seats",
    blurb: "Private and government buses between Kattankulathur and the city.",
    emoji: "🚌",
  },
  movie: {
    label: "Movie",
    plural: "Movie shows",
    blurb: "Spare seats for a show at the malls around KTR.",
    emoji: "🎬",
  },
  event: {
    label: "Event",
    plural: "Event & fest passes",
    blurb: "College fests, gigs, workshops and conference passes.",
    emoji: "🎟️",
  },
};

export function formatPrice(price: number): string {
  if (price === 0) return "Free";
  return `₹${price.toLocaleString("en-IN")}`;
}

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: TIME_ZONE,
});

const timeFormatter = new Intl.DateTimeFormat("en-IN", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: TIME_ZONE,
});

/** Deterministic formatting (fixed locale + IST) so server and client HTML match. */
export function formatEventDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Date not set";
  return `${dateFormatter.format(date)} · ${timeFormatter.format(date).toLowerCase()}`;
}

/** Next few days as chips for the browse date strip, in IST. */
export function upcomingDays(count = 7): { value: string; weekday: string; day: string }[] {
  const valueFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const weekdayFormatter = new Intl.DateTimeFormat("en-IN", { weekday: "short", timeZone: TIME_ZONE });
  const dayFormatter = new Intl.DateTimeFormat("en-IN", { day: "2-digit", timeZone: TIME_ZONE });

  return Array.from({ length: count }, (_, index) => {
    const date = new Date(Date.now() + index * 86_400_000);
    return {
      value: valueFormatter.format(date),
      weekday: weekdayFormatter.format(date).toUpperCase(),
      day: dayFormatter.format(date),
    };
  });
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return dateFormatter.format(date);
}

export function formatPostedAgo(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const minutes = Math.max(0, Math.round((Date.now() - then) / 60000));
  if (minutes < 60) return `${minutes || 1} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return formatShortDate(iso);
}

/** Value for <input type="datetime-local"> in IST. */
export function toDateTimeLocalValue(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "00";
  const hour = get("hour") === "24" ? "00" : get("hour");
  return `${get("year")}-${get("month")}-${get("day")}T${hour}:${get("minute")}`;
}

export function isUpcoming(iso: string): boolean {
  const time = new Date(iso).getTime();
  return Number.isFinite(time) && time > Date.now();
}
