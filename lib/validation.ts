import { CATEGORIES, REPORT_REASONS, type Category } from "./types";

/** Shared by the browser form and the server action — same rules both sides. */
export const MAX_LISTINGS_PER_DAY = 5;
export const MAX_PRICE = 100_000;
export const MAX_NOTE_LENGTH = 500;

export type FieldErrors = Record<string, string>;

export interface ListingFormValues {
  title: string;
  category: string;
  route: string;
  eventAt: string;
  price: string;
  note: string;
  whatsapp: string;
}

export interface ListingPayload {
  title: string;
  category: Category;
  route: string;
  event_at: string;
  price: number;
  note: string | null;
  whatsapp: string;
}

export type ValidationResult =
  | { ok: true; data: ListingPayload }
  | { ok: false; errors: FieldErrors };

/** Trim, collapse runs of whitespace and drop control characters. */
export function cleanText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Accepts 9876543210, +91 98765 43210, 09876543210 …
 * Returns the digits wa.me expects (91XXXXXXXXXX) or null when invalid.
 */
export function normalizeWhatsapp(raw: string): string | null {
  let digits = raw.replace(/[^\d]/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  if (!/^[6-9]\d{9}$/.test(digits)) return null;
  return `91${digits}`;
}

/** 9876543210 -> +91 98765 43210 (only ever shown to the seller themselves). */
export function formatWhatsappForOwner(stored: string): string {
  const digits = stored.replace(/[^\d]/g, "");
  const local = digits.length === 12 ? digits.slice(2) : digits;
  if (local.length !== 10) return stored;
  return `+91 ${local.slice(0, 5)} ${local.slice(5)}`;
}

/** Reads the listing form's fields, so the client form and server action agree on names. */
export function readListingForm(formData: FormData): ListingFormValues {
  const read = (key: string) => String(formData.get(key) ?? "");
  return {
    title: read("title"),
    category: read("category"),
    route: read("route"),
    eventAt: read("eventAt"),
    price: read("price"),
    note: read("note"),
    whatsapp: read("whatsapp"),
  };
}

/**
 * Reads a form date as India Standard Time, whatever timezone the server runs in.
 * "2026-12-11T21:20" means 9:20 pm IST, not 9:20 pm UTC. Strings that already
 * carry Z or an offset are kept as absolute times.
 */
export function parseIstDateTime(raw: string): Date | null {
  const value = raw.trim();
  if (!value) return null;

  if (/[zZ]$|[+-]\d{2}:?\d{2}$/.test(value)) {
    const absolute = new Date(value);
    return Number.isNaN(absolute.getTime()) ? null : absolute;
  }

  const parts = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value);
  if (!parts) {
    const fallback = new Date(value);
    return Number.isNaN(fallback.getTime()) ? null : fallback;
  }

  const [, year, month, day, hour, minute, second] = parts;
  const utcMillis = Date.UTC(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
    second ? Number(second) : 0,
  );

  // IST is UTC+5:30 all year — no daylight saving.
  return new Date(utcMillis - 19_800_000);
}

export function isValidCategory(value: unknown): value is Category {
  return typeof value === "string" && (CATEGORIES as readonly string[]).includes(value);
}

export function validateListingInput(values: ListingFormValues): ValidationResult {
  const errors: FieldErrors = {};

  const title = cleanText(values.title);
  if (title.length < 3) errors.title = "Give the listing a short title (at least 3 characters).";
  else if (title.length > 120) errors.title = "Keep the title under 120 characters.";

  const category = values.category;
  if (!isValidCategory(category)) errors.category = "Pick a category.";

  const route = cleanText(values.route);
  if (route.length < 2) errors.route = "Add the route or venue (for example: KTR → Egmore).";
  else if (route.length > 160) errors.route = "Keep the route or venue under 160 characters.";

  const rawDate = typeof values.eventAt === "string" ? values.eventAt.trim() : "";
  let eventAtIso = "";
  if (!rawDate) {
    errors.eventAt = "Pick the travel or show date and time.";
  } else {
    const parsed = parseIstDateTime(rawDate);
    if (!parsed) {
      errors.eventAt = "That date and time could not be read.";
    } else if (parsed.getTime() < Date.now() - 5 * 60 * 1000) {
      errors.eventAt = "The date and time has already passed.";
    } else {
      eventAtIso = parsed.toISOString();
    }
  }

  const priceDigits = typeof values.price === "string" ? values.price.replace(/[^\d]/g, "") : "";
  const price = priceDigits === "" ? NaN : Number(priceDigits);
  if (!Number.isFinite(price)) errors.price = "Enter an asking price in rupees (0 is fine for a free pass).";
  else if (price > MAX_PRICE) errors.price = `Keep the price under ₹${MAX_PRICE.toLocaleString("en-IN")}.`;

  const note = cleanText(values.note);
  if (note.length > MAX_NOTE_LENGTH) errors.note = `Keep the note under ${MAX_NOTE_LENGTH} characters.`;

  const whatsapp = normalizeWhatsapp(typeof values.whatsapp === "string" ? values.whatsapp : "");
  if (!whatsapp) errors.whatsapp = "Enter a valid 10-digit Indian mobile number.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    data: {
      title,
      category: category as Category,
      route,
      event_at: eventAtIso,
      price: Math.round(price),
      note: note.length > 0 ? note : null,
      whatsapp: whatsapp as string,
    },
  };
}

export function validateReport(values: { reason: string; details: string }): {
  ok: boolean;
  errors: FieldErrors;
  data?: { reason: string; details: string | null };
} {
  const errors: FieldErrors = {};
  const reason = cleanText(values.reason);
  if (!(REPORT_REASONS as readonly string[]).includes(reason)) {
    errors.reason = "Choose one of the reasons.";
  }
  const details = cleanText(values.details);
  if (details.length > 500) errors.details = "Keep the details under 500 characters.";
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, errors, data: { reason, details: details || null } };
}

export function validateEmail(raw: unknown): string | null {
  const email = cleanText(raw).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) return null;
  return email;
}
