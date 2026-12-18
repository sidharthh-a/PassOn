# PassOn

A noticeboard for students to pass on spare tickets. Students post spare train,
bus, movie and event passes; other students find them, filter by date, and
contact the seller on WhatsApp — without the seller's number ever appearing on
the page.

Built with Next.js (App Router), TypeScript, Tailwind CSS and Supabase.

---

## What it does

- **Listings** in four categories — Train, Bus, Movie, Event/Fest pass — with
  title, route or venue, date and time, asking price, an optional note and a
  private WhatsApp number.
- **Browse** with search, category tabs, a date filter, and sorting by soonest,
  newest or cheapest.
- **Automatic expiry** — anything past its travel/show time disappears from the
  feed. Sellers still see their own history.
- **WhatsApp privacy** — numbers are stored in a column the public API cannot
  read. A signed-in buyer taps *Contact seller* and the server returns a
  `wa.me` link with a prefilled message.
- **Seller dashboard** — create, edit, mark sold and delete listings.
- **Trust & safety** — report button on every listing, verified-seller badges
  set by moderators, a posting limit of 5 listings per 24 hours, and safety
  tips on the home page, browse page and listing page.
- **Moderation page** at `/admin` — review reports, remove listings, verify
  sellers.
- **Monetisation placeholders** — a sponsor card on the home page and
  interleaved in the browse feed. Static HTML only: no ad scripts, no trackers.
- **Static pages** — About, Terms, Privacy, Safety tips. The terms state that
  PassOn only connects people, does not verify tickets, and that train
  tickets cannot be resold or name-changed informally.
- **Design** — mobile-first with a bottom navigation bar, big tap targets, dark
  mode, skeleton loaders, empty states and labelled forms.

---

## 1. Run it locally

```bash
npm install
cp .env.example .env.local   # then fill in the Supabase values below
npm run dev
```

Open <http://localhost:3000>.

The site renders without Supabase (with a friendly setup notice), but nothing
can be posted or signed in until you connect a project.

---

## 2. Create the Supabase project

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query**, paste the whole of
   [`supabase/schema.sql`](supabase/schema.sql) and run it. It creates the
   tables, indexes, row-level security, privacy grants and moderation
   functions. It is safe to run again.
3. Open **Project Settings → API** and copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon / publishable key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role key** → `SUPABASE_SERVICE_ROLE_KEY` (seed script only —
     never expose this to the browser or commit it)

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Restart `npm run dev` after changing `.env.local`.

---

## 3. Sign-in

Sign-in works out of the box with **email and password**, and Google is a second
option. No email is sent for signup: `mailer_autoconfirm` is on in Supabase, so a
new account is usable at once.

### Email and password (default)

1. In Supabase: **Authentication → Providers → Email** must be enabled (it is by
   default).
2. Turn on **Confirm email → disable** (or set `mailer_autoconfirm = true`) so
   signups need no email delivery.
3. Passwords must be at least 8 characters. That limit is set in
   **Authentication → Providers → Email → Minimum password length**.

Users who forget a password need an email reset, which Supabase's built-in
sender limits to a few messages per hour. Configure custom SMTP under
**Authentication → SMTP** before you depend on password resets.

### Google (optional, OAuth 2.0)

The Google button only works after these steps. Until then it shows "Google
sign-in is not switched on yet" and email/password still works.

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials),
   create an **OAuth client ID** of type **Web application**.
2. Add this **Authorized redirect URI** (use your own project ref):

   ```text
   https://<project-ref>.supabase.co/auth/v1/callback
   ```

3. In Supabase: **Authentication → Providers → Google** → enable it and paste
   the client ID and client secret from step 1.
4. In **Authentication → URL Configuration**, set **Site URL** to your domain and
   add `<your-domain>/auth/callback` to the redirect allow-list. For example
   `http://localhost:3000/auth/callback` and
   `https://your-domain/auth/callback`.

After Google sends the visitor back, `/auth/callback` swaps the code for a
session cookie and forwards them to the page they wanted. That destination waits
in a short-lived `passon_next` cookie, so the redirect URI stays free of query
parameters. A user who signs in with Google on the same email address as an
existing password account lands in that same account.

---

## 4. Seed sample data

```bash
npm run seed
```

This creates demo accounts, profiles and ten listings (one free, one reported
so the moderation queue is not empty). It reads credentials from
`.env.local`, needs the service-role key, and can be run repeatedly — it
replaces only the demo listings.

Demo accounts (password `PassOnDemo!2026` — you can sign in with them on the
site using the email and password form):

| Email | Role |
| --- | --- |
| `moderator@passon.test` | moderator (can open `/admin`) |
| `arun@passon.test` | verified seller |
| `divya@passon.test`, `farhan@passon.test`, `meera@passon.test` | sellers |

These addresses are not real inboxes, so use the password on the login page.

### Make yourself a moderator

After you sign in once, run this in the SQL editor with your own email:

```sql
update public.profiles
set is_admin = true
where id = (select id from auth.users where email = 'you@example.com');
```

Then open `/admin`. The page also shows this snippet if a non-admin visits it.

---

## 5. Deploy to Vercel

1. Push the repository to GitHub.
2. In Vercel, **Add New → Project** and import the repo. The Next.js defaults
   are correct — no build settings to change.
3. Add the same four environment variables under **Settings → Environment
   Variables** (set `NEXT_PUBLIC_SITE_URL` to your Vercel URL).
4. Deploy, then in Supabase set the **Site URL** to your domain and add
   `https://your-domain/auth/callback` to the redirect allow-list.
5. Run `supabase/schema.sql` against the same Supabase project if you have not
   already, and promote yourself to moderator.

---

## How the privacy actually works

This is the part worth understanding before changing the schema.

- `public.listings.whatsapp` is **not granted** to the `anon` or
  `authenticated` roles (column-level `GRANT`/`REVOKE` in
  `supabase/schema.sql`), so no `select` from the browser or server can read it.
- A signed-in buyer's *Contact seller* button calls the server action
  `getSellerContactAction`, which calls the `get_seller_contact(listing_id)`
  security-definer function. That function checks `auth.uid()` is not null,
  checks the listing is still live, and returns only the number for that one
  listing.
- The number is then turned into a `wa.me` link and handed to the browser — it
  is never rendered into any page, cache or feed payload.
- The seller's own number is available to the seller (and moderators) through
  `get_my_listing_whatsapp` so the edit form can prefill it.
- Moderators read reports and full listing rows through `admin_*` functions
  that re-check `is_admin()` on the server. The app never needs the service-role
  key at runtime.

## Rate limiting and rules

- **Posting:** at most 5 new listings per account per rolling 24 hours. Enforced
  twice — in the server action for a friendly message, and in a database
  trigger so it cannot be bypassed by calling the API directly.
- **Reporting:** at most 10 reports per account per day.
- **Expiry:** a listing is public only while `status = 'active'` and
  `event_at > now()`. RLS also lets a seller see their own expired and sold
  listings, and moderators see everything.
- **Ownership:** RLS restricts insert/update/delete to `seller_id = auth.uid()`
  (moderators additionally). Client-supplied prices and dates are re-validated
  on the server with the same rules the form uses (`lib/validation.ts`).

## Project structure

```
app/
  page.tsx                     Home: hero, categories, live feed, sponsor slot
  browse/page.tsx              Search, category tabs, date filter, sort
  listings/[id]/page.tsx       Listing detail + contact + report
  dashboard/                   Seller dashboard, new listing, edit listing
  admin/page.tsx               Moderation queue (reports, listings, sellers)
  login/page.tsx               Email/password + Google sign-in
  auth/callback/route.ts       OAuth landing point: code -> session cookie
  about|terms|privacy|safety/  Static pages
  layout.tsx, globals.css      Shell, theme, design tokens
components/                    UI: cards, forms, filters, nav, sponsor slot…
lib/
  validation.ts                Shared client + server validation
  listings.ts                  Read queries and admin reads
  supabase/                    Server and config clients
  actions/                     Server actions (listings, reports, admin, auth)
supabase/schema.sql            Tables, RLS, privacy grants, RPCs
scripts/seed.mjs               Sample data
proxy.ts                       Refreshes the Supabase session cookie
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server on port 3000 |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | TypeScript check without emitting |
| `npm run seed` | Insert sample accounts, listings and a report |

## Colours and theming

The palette lives in `app/globals.css` as CSS variables (`--paper`, `--brand`,
`--accent`, …) wired into Tailwind v4 with `@theme inline`. Dark mode is a
`dark` class on `<html>`, applied before first paint from `localStorage` or the
OS preference, and toggled from the header.

## Speed checks, extra SQL and regions

**Timing flag (`PERF_LOG`).** Server timings are off by default. Set
`PERF_LOG=1` when you build or start the app to log each timed step (auth,
DB query, server action) to `.logs/perf-server.log`, or to the file named by
`PERF_LOG_FILE`. Do not set it in production.

```bash
PERF_LOG=1 PERF_LOG_FILE=.logs/perf.log npm run build
PERF_LOG=1 PERF_LOG_FILE=.logs/perf.log npm run start
```

**Part B SQL.** After `schema.sql` and `perf.sql`, run
[`supabase/perf-part-b.sql`](supabase/perf-part-b.sql) in the Supabase SQL
editor. It adds feed indexes without the old `is_boosted` column and rewrites
the remaining row-level security policies to use `(select auth.uid())`. It is
safe to run again. The app does not run it for you. The old boost indexes from
`perf.sql` are left in place and can be dropped later.

**Regions.** Keep the Supabase project and the Vercel functions in the same
region. Every Supabase call pays one network round trip, so a far region adds
that delay to every page and button. For example, a Supabase project in
`ap-northeast-2` (Seoul) should pair with Vercel functions in `icn1`. Vercel
uses `iad1` (US East) by default; set the region under **Project Settings →
Functions → Region**, or add `"regions": ["icn1"]` to `vercel.json`.

**Access token check.** The server checks sign-in tokens with
`supabase.auth.getClaims()` (in `proxy.ts`, `getCurrentUser` and `/api/me`).
Projects that sign tokens with ES256 keys are checked locally and need no
Auth round trip. Projects with symmetric (HS256) keys fall back to
`auth.getUser()` automatically, so the check stays the same but is slower.

---

## Notes and limits

- Payments never happen on PassOn. The platform only connects people, and
  the terms say so plainly.
- Ticket images, PNRs and ID details are deliberately not collected — the note
  field asks sellers not to post them.
- Sponsor slots are placeholders. There is no ad SDK, pixel or third-party
  script anywhere in the project.
- The site does not automatically delete expired rows; it hides them. Add a
  scheduled Supabase `pg_cron` job later if you want them pruned.
