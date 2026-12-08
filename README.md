# PassOn KTR

A hyper-local ticket resale and connection platform for college students around
**Kattankulathur (KTR), Chennai**. Students post spare train, bus, movie and
event passes; other students find them, filter by date, and contact the seller
on WhatsApp — without the seller's number ever appearing on the page.

Built with Next.js (App Router), TypeScript, Tailwind CSS and Supabase.

---

## What it does

- **Listings** in four categories — Train, Bus, Movie, Event/Fest pass — with
  title, route or venue, date and time, asking price, an optional note and a
  private WhatsApp number.
- **Browse** with search, category tabs, a date filter, and sorting by soonest,
  newest or cheapest. Boosted listings float to the top.
- **Automatic expiry** — anything past its travel/show time disappears from the
  feed. Sellers still see their own history.
- **WhatsApp privacy** — numbers are stored in a column the public API cannot
  read. A signed-in buyer taps *Contact seller* and the server returns a
  `wa.me` link with a prefilled message.
- **Seller dashboard** — create, edit, boost, mark sold and delete listings.
- **Trust & safety** — report button on every listing, verified-seller badges
  set by moderators, a posting limit of 5 listings per 24 hours, and safety
  tips on the home page, browse page and listing page.
- **Moderation page** at `/admin` — review reports, remove listings, verify
  sellers.
- **Monetisation placeholders** — a sponsor card on the home page and
  interleaved in the browse feed. Static HTML only: no ad scripts, no trackers.
- **Static pages** — About, Terms, Privacy, Safety tips. The terms state that
  PassOn KTR only connects people, does not verify tickets, and that train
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

## 3. Email OTP sign-in

Sign-in uses a one-time code, so there are no passwords to manage.

1. In Supabase: **Authentication → Providers → Email** is enabled by default.
2. The default magic-link email works out of the box. To show the **6-digit
   code** in the email as well (the login page asks for it), edit
   **Authentication → Email Templates → Magic Link** and add:

   ```html
   <p>Your PassOn KTR code: <strong>{{ .Token }}</strong></p>
   ```

   Keep the `{{ .ConfirmationURL }}` link too — both paths work: paste the code,
   or click the link (handled by `/auth/callback`).
3. For local testing, set **Authentication → URL Configuration → Site URL** to
   `http://localhost:3000` and add `http://localhost:3000/auth/callback` to the
   redirect allow-list. On Vercel, use your deployed domain instead.
4. Supabase's built-in email sender is rate limited and meant for testing. For
   real traffic, configure custom SMTP under **Authentication → SMTP**.

---

## 4. Seed sample data

```bash
npm run seed
```

This creates demo accounts, profiles and ten listings (one boosted, one free,
one reported so the moderation queue is not empty). It reads credentials from
`.env.local`, needs the service-role key, and can be run repeatedly — it
replaces only the demo listings.

Demo accounts (password `PassOnDemo!2026`, or just sign in with the email code):

| Email | Role |
| --- | --- |
| `moderator@passonktr.test` | moderator (can open `/admin`) |
| `arun@passonktr.test` | verified seller |
| `divya@passonktr.test`, `farhan@passonktr.test`, `meera@passonktr.test` | sellers |

Using Supabase's built-in email sandbox, delivery only works to addresses that
belong to your Supabase project members. For arbitrary demo addresses, add
custom SMTP or use the password above. (The login page is OTP-only; the demo
password is there so you can also call `supabase.auth.signInWithPassword`
from a script.)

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
  login/page.tsx               Email OTP sign-in
  auth/callback/route.ts       Landing point for the emailed sign-in link
  about|terms|privacy|safety/  Static pages
  layout.tsx, globals.css      Shell, theme, design tokens
components/                    UI: cards, forms, filters, nav, sponsor slot…
lib/
  validation.ts                Shared client + server validation
  listings.ts                  Read queries and admin reads
  supabase/                    Browser, server and config clients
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

## Notes and limits

- Payments never happen on PassOn KTR. The platform only connects people, and
  the terms say so plainly.
- Ticket images, PNRs and ID details are deliberately not collected — the note
  field asks sellers not to post them.
- Sponsor slots are placeholders. There is no ad SDK, pixel or third-party
  script anywhere in the project.
- The site does not automatically delete expired rows; it hides them. Add a
  scheduled Supabase `pg_cron` job later if you want them pruned.
