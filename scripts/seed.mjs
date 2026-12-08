#!/usr/bin/env node
/**
 * PassOn KTR — sample data
 *
 * Creates a handful of demo accounts, profiles and listings so the site has
 * something to show. Safe to run more than once: it reuses existing demo
 * accounts and replaces only the listings it created.
 *
 * Requirements: SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY, read from
 * .env.local (or the process environment).
 *
 *   npm run seed
 */

import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const DEMO_PASSWORD = "PassOnDemo!2026"; // only used by demo accounts

function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    try {
      const text = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
      for (const line of text.split("\n")) {
        const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
        if (!match) continue;
        const key = match[1];
        let value = match[2].trim();
        if (
          (value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))
        ) {
          value = value.slice(1, -1);
        }
        if (!process.env[key]) process.env[key] = value;
      }
    } catch {
      // file does not exist — fall back to the process environment
    }
  }
}

loadEnv();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error(
    "\nMissing credentials.\n" +
      "Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to .env.local,\n" +
      "then run `npm run seed` again.\n",
  );
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

/** A date/time `days` from today at `hour:minute` India time, as ISO. */
function ist(days, hour, minute = 0) {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days, hour - 5, minute - 30),
  ).toISOString();
}

const PEOPLE = [
  { key: "admin", email: "moderator@passonktr.test", name: "KTR Moderator", verified: true, admin: true },
  { key: "arun", email: "arun@passonktr.test", name: "Arun", verified: true, admin: false },
  { key: "divya", email: "divya@passonktr.test", name: "Divya", verified: false, admin: false },
  { key: "farhan", email: "farhan@passonktr.test", name: "Farhan", verified: false, admin: false },
  { key: "meera", email: "meera@passonktr.test", name: "Meera", verified: false, admin: false },
];

async function findUserByEmail(email) {
  let page = 1;
  for (;;) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const found = data.users.find((user) => user.email?.toLowerCase() === email.toLowerCase());
    if (found) return found;
    if (data.users.length < 200) return null;
    page += 1;
  }
}

async function ensureUser(person) {
  const existing = await findUserByEmail(person.email);
  if (existing) return existing;

  const { data, error } = await supabase.auth.admin.createUser({
    email: person.email,
    password: DEMO_PASSWORD,
    email_confirm: true,
    user_metadata: { display_name: person.name },
  });
  if (error) throw new Error(`Could not create ${person.email}: ${error.message}`);
  return data.user;
}

const LISTINGS = [
  {
    seller: "arun",
    title: "2 sleeper seats, KTR to Egmore",
    category: "train",
    route: "Kattankulathur (KTR) → Egmore",
    event_at: ist(2, 21, 20),
    price: 380,
    note: "Booked for the Friday trip but I have a lab practical. Side lower + upper, same bay. Happy to meet at the station before the train.",
    boosted: true,
    whatsapp: "919841012301",
  },
  {
    seller: "divya",
    title: "Chennai bus seat — Tambaram to KTR, Sunday evening",
    category: "bus",
    route: "Tambaram → Kattankulathur",
    event_at: ist(3, 18, 45),
    price: 120,
    note: "Private sleeper, seat 14. Boarding point is the Tambaram bus stand. Can share the booking confirmation before you pay.",
    boosted: false,
    whatsapp: "919841012302",
  },
  {
    seller: "farhan",
    title: "Dune: Part Two, 2 seats — PVR Grand Galada",
    category: "movie",
    route: "PVR Grand Galada, Chennai",
    event_at: ist(1, 19, 15),
    price: 700,
    note: "Recliner row, two adjacent seats. Show is tomorrow evening. I can walk in with you if that helps.",
    boosted: false,
    whatsapp: "919841012303",
  },
  {
    seller: "meera",
    title: "Techofes day pass (3 days)",
    category: "event",
    route: "VIT Chennai campus, Vandalur-Kelambakkam Road",
    event_at: ist(6, 10, 0),
    price: 900,
    note: "Three-day pass, includes the pro-show. I am graduating this semester and cannot attend.",
    boosted: true,
    whatsapp: "919841012304",
  },
  {
    seller: "arun",
    title: "Egmore to KTR, Monday morning express",
    category: "train",
    route: "Egmore → Kattankulathur (KTR)",
    event_at: ist(4, 6, 40),
    price: 0,
    note: "Free. I am not using the return leg, so whoever needs it can have it — name change through IRCTC only.",
    boosted: false,
    whatsapp: "919841012301",
  },
  {
    seller: "divya",
    title: "Spare seat for the 8:30 pm show, Sathyam",
    category: "movie",
    route: "Sathyam Cinemas, Royapettah",
    event_at: ist(5, 20, 30),
    price: 320,
    note: "Balcony seat, row F. Friend dropped out.",
    boosted: false,
    whatsapp: "919841012302",
  },
  {
    seller: "farhan",
    title: "KTR to CMBT, Sat night bus",
    category: "bus",
    route: "Kattankulathur (KTR) → CMBT",
    event_at: ist(7, 23, 0),
    price: 250,
    note: "AC sleeper, lower berth. Bus leaves from the Potheri junction around 11:15 pm.",
    boosted: false,
    whatsapp: "919841012303",
  },
  {
    seller: "meera",
    title: "Campus fest concert pass — single day",
    category: "event",
    route: "Main auditorium, VIT Chennai",
    event_at: ist(9, 18, 0),
    price: 450,
    note: "Concert-only pass for the closing night.",
    boosted: false,
    whatsapp: "919841012304",
  },
  {
    seller: "arun",
    title: "Potheri to Marina bus ticket, tomorrow",
    category: "bus",
    route: "Potheri → Marina Beach",
    event_at: ist(1, 8, 15),
    price: 85,
    note: "Early morning bus. Single seat.",
    boosted: false,
    whatsapp: "919841012301",
  },
  {
    seller: "divya",
    title: "Train seat to Villupuram, Sunday",
    category: "train",
    route: "Kattankulathur (KTR) → Villupuram",
    event_at: ist(8, 15, 10),
    price: 210,
    note: "Passenger ticket. Please read the safety note about train ticket transfers before messaging.",
    boosted: false,
    whatsapp: "919841012302",
  },
];

async function main() {
  console.log("→ Preparing demo accounts…");
  const users = {};
  for (const person of PEOPLE) {
    const user = await ensureUser(person);
    users[person.key] = user;

    const { error } = await supabase.from("profiles").upsert(
      {
        id: user.id,
        display_name: person.name,
        is_verified: person.verified,
        is_admin: person.admin,
      },
      { onConflict: "id" },
    );
    if (error) throw new Error(`Profile for ${person.email}: ${error.message}`);
  }

  console.log("→ Clearing previous demo listings…");
  const sellerIds = ["arun", "divya", "farhan", "meera"].map((key) => users[key].id);
  const { error: deleteError } = await supabase.from("listings").delete().in("seller_id", sellerIds);
  if (deleteError) throw new Error(deleteError.message);

  console.log("→ Inserting sample listings…");
  const rows = LISTINGS.map((listing) => ({
    seller_id: users[listing.seller].id,
    title: listing.title,
    category: listing.category,
    route: listing.route,
    event_at: listing.event_at,
    price: listing.price,
    note: listing.note,
    whatsapp: listing.whatsapp,
    status: "active",
    is_boosted: listing.boosted,
  }));

  const { data: inserted, error: insertError } = await supabase.from("listings").insert(rows).select("id, title");
  if (insertError) throw new Error(insertError.message);

  console.log("→ Adding one open report for the moderation queue…");
  const reported = inserted.find((row) => row.title.startsWith("Spare seat for the 8:30"));
  if (reported) {
    await supabase.from("reports").insert({
      listing_id: reported.id,
      reporter_id: users.meera.id,
      reason: "Price looks wrong or misleading",
      details: "Asking price seems higher than the actual ticket cost.",
    });
  }

  console.log(`\nDone. ${inserted.length} listings created.`);
  console.log("Moderator login: moderator@passonktr.test (use the email code, or the demo password below)");
  console.log(`Demo password for all sample accounts: ${DEMO_PASSWORD}`);
  console.log("Promote any real account with:");
  console.log("  update public.profiles set is_admin = true where id = (select id from auth.users where email = 'you@example.com');\n");
}

main().catch((error) => {
  console.error("\nSeed failed:", error.message, "\n");
  process.exit(1);
});
