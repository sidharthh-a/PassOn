import { z } from "zod";
import { CATEGORIES, REPORT_REASONS, type Category } from "./types";
import { joinRoute, usesFromTo } from "./routes";

/** Shared by the browser form and the server action — same rules both sides. */
export const MAX_LISTINGS_PER_DAY = 5;
export const MAX_PRICE = 100_000;
export const MAX_NOTE_LENGTH = 500;

export type FieldErrors = Record<string, string>;

export interface ListingFormValues {
  title: string;
  category: string;
  /** Filled for train and bus posts; route is built from these two. */
  from: string;
  to: string;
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

/** 919876543210 -> 9876543210, so the edit form shows the local number next to its fixed +91 prefix. */
export function whatsappForInput(stored: string): string {
  const digits = stored.replace(/[^\d]/g, "");
  return digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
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
  const category = read("category");
  // Train and bus posts have separate From/To fields; movie and event keep venue.
  const from = read("from").trim();
  const to = read("to").trim();
  const route = usesFromTo(category) && (from || to) ? joinRoute(from, to) : read("route");
  return {
    title: read("title"),
    category,
    from,
    to,
    route,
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

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

/* ------------------------------- schemas -------------------------------- */

const textField = (min: number, max: number, shortMessage: string, longMessage: string) =>
  z.preprocess(
    (value) => cleanText(value),
    z.string().min(min, shortMessage).max(max, longMessage),
  );

const priceField = z.string().superRefine((value, ctx) => {
  const digits = value.replace(/[^\d]/g, "");
  const price = digits === "" ? Number.NaN : Number(digits);
  if (!Number.isFinite(price)) {
    ctx.addIssue({ code: "custom", message: "Enter an asking price in rupees (0 is fine for a free pass)." });
  } else if (price > MAX_PRICE) {
    ctx.addIssue({ code: "custom", message: `Keep the price under ₹${MAX_PRICE.toLocaleString("en-IN")}.` });
  }
});

const eventAtField = z.string().superRefine((value, ctx) => {
  const raw = value.trim();
  if (!raw) {
    ctx.addIssue({ code: "custom", message: "Pick the travel or show date and time." });
    return;
  }
  const parsed = parseIstDateTime(raw);
  if (!parsed) {
    ctx.addIssue({ code: "custom", message: "That date and time could not be read." });
  } else if (parsed.getTime() < Date.now() - 5 * 60 * 1000) {
    ctx.addIssue({ code: "custom", message: "The date and time has already passed." });
  }
});

const whatsappField = z
  .string()
  .max(20, "Enter a valid 10-digit Indian mobile number.")
  .superRefine((value, ctx) => {
    if (!normalizeWhatsapp(value)) {
      ctx.addIssue({ code: "custom", message: "Enter a valid 10-digit Indian mobile number." });
    }
  });

const listingSchema = z.object({
  title: textField(
    3,
    120,
    "Give the listing a short title (at least 3 characters).",
    "Keep the title under 120 characters.",
  ),
  category: z.string().refine(isValidCategory, "Pick a category."),
  route: textField(
    2,
    160,
    "Add where you are travelling from and to, or the venue.",
    "Keep the route or venue under 160 characters.",
  ),
  eventAt: eventAtField,
  price: priceField,
  note: z.preprocess((value) => cleanText(value), z.string().max(MAX_NOTE_LENGTH, `Keep the note under ${MAX_NOTE_LENGTH} characters.`)),
  whatsapp: whatsappField,
});

const reportSchema = z.object({
  reason: z.preprocess(
    (value) => cleanText(value),
    z.string().refine((value) => (REPORT_REASONS as readonly string[]).includes(value), "Choose one of the reasons."),
  ),
  details: z.preprocess(
    (value) => cleanText(value),
    z.string().max(500, "Keep the details under 500 characters."),
  ),
});

const emailSchema = z.preprocess(
  (value) => cleanText(value).toLowerCase(),
  z
    .string()
    .max(254, "Enter a valid email address.")
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Enter a valid email address."),
);

const displayNameSchema = z.preprocess(
  (value) => cleanText(value),
  z
    .string()
    .min(2, "Use at least 2 characters.")
    .max(40, "Keep it under 40 characters."),
);

function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}

/* ------------------------------ validators ------------------------------ */

export function validateListingInput(values: ListingFormValues): ValidationResult {
  if (usesFromTo(values.category)) {
    const from = cleanText(values.from);
    const to = cleanText(values.to);
    if (!from && !to) {
      return { ok: false, errors: { route: "Add where you are travelling from and to." } };
    }
    if (!from) return { ok: false, errors: { route: "Add where you are travelling from." } };
    if (!to) return { ok: false, errors: { route: "Add where you are travelling to." } };
  }

  const parsed = listingSchema.safeParse(values);
  if (!parsed.success) return { ok: false, errors: toFieldErrors(parsed.error) };

  const data = parsed.data;
  const eventAt = parseIstDateTime(data.eventAt);
  const price = Number(data.price.replace(/[^\d]/g, ""));

  return {
    ok: true,
    data: {
      title: data.title,
      category: data.category as Category,
      route: data.route,
      event_at: (eventAt as Date).toISOString(),
      price: Math.round(price),
      note: data.note.length > 0 ? data.note : null,
      whatsapp: normalizeWhatsapp(data.whatsapp) as string,
    },
  };
}

export function validateReport(values: { reason: string; details: string }): {
  ok: boolean;
  errors: FieldErrors;
  data?: { reason: string; details: string | null };
} {
  const parsed = reportSchema.safeParse(values);
  if (!parsed.success) return { ok: false, errors: toFieldErrors(parsed.error) };

  return {
    ok: true,
    errors: {},
    data: { reason: parsed.data.reason, details: parsed.data.details || null },
  };
}

export function validateEmail(raw: unknown): string | null {
  const parsed = emailSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

/** Returns the cleaned name, or the message to show under the field. */
export function validateDisplayName(raw: unknown): { name: string; error?: string } {
  const parsed = displayNameSchema.safeParse(raw);
  if (!parsed.success) return { name: "", error: toFieldErrors(parsed.error).form ?? parsed.error.issues[0]?.message };
  return { name: parsed.data };
}
