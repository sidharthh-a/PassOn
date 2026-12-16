import { buildMetadata } from "@/lib/metadata";

export const metadata = buildMetadata({
  title: "Privacy policy",
  description: "What PassOn collects, what it never shows publicly, and how to get your data removed.",
  path: "/privacy",
});

// Pure static page: no Supabase, no auth, no cookies. The build fails if that changes.
export const dynamic = "error";

const UPDATED = "11 December 2026";

export default function PrivacyPage() {
  return (
    <div className="shell max-w-3xl space-y-6 page-pad legal">
      <header>
        <p className="eyebrow">Privacy</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.02em] text-ink">Privacy policy</h1>
        <p className="mt-2 text-sm text-muted">Last updated: {UPDATED}</p>
      </header>

      <div className="callout leading-relaxed">
        <p className="mt-0">
          <strong>The short version:</strong> we store your email to sign you in, the listing details you
          type, and your WhatsApp number so a signed-in buyer can reach you. Your number is never shown on a
          listing page.
        </p>
      </div>

      <section>
        <h2>1. What we collect</h2>
        <ul>
          <li>
            <strong>Account details:</strong> your email address and, if you sign in with Google, your name.
            Our authentication provider (Supabase) stores them. A password is stored only in a scrambled
            form, and we never see the plain text.
          </li>
          <li>
            <strong>Profile:</strong> the display name you choose and whether a moderator has verified your
            account.
          </li>
          <li>
            <strong>Listings:</strong> title, category, route or venue, date and time, price, your optional
            note, and the WhatsApp number you provide for that listing.
          </li>
          <li>
            <strong>Reports:</strong> the reason and details you send when reporting a listing, linked to your
            account so moderators can follow up.
          </li>
          <li>
            <strong>Technical data:</strong> our hosting provider keeps standard server logs (IP address,
            browser, pages requested) for security and debugging. To slow down abuse we keep short-lived
            counters (for sign-in, password reset and contact-seller attempts). The address or account is
            stored only as a one-way hash.
          </li>
        </ul>
      </section>

      <section>
        <h2>2. What is public and what is not</h2>
        <p>
          Listings are public: titles, categories, routes, dates, prices, notes, your display name and
          verification badge can be seen by anyone, signed in or not.
        </p>
        <p>
          <strong>Your WhatsApp number is never public.</strong> It is stored in a column that the public
          website cannot read. When a signed-in buyer taps “Contact seller”, the server fetches the number and
          returns a WhatsApp link for that one action.
        </p>
      </section>

      <section>
        <h2>3. How we use it</h2>
        <ul>
          <li>To show listings and let buyers contact sellers.</li>
          <li>To keep the board safe: rate limiting, moderation, and handling reports.</li>
          <li>To send a password-reset email when you ask for one. We do not send marketing email.</li>
        </ul>
        <p>We do not sell your data, and we do not run advertising trackers.</p>
      </section>

      <section>
        <h2>4. Who can see your number</h2>
        <p>
          Signed-in buyers who ask for it, and moderators if a listing is reported. WhatsApp itself receives
          the number when you or the buyer open a chat. Their privacy policy applies to that conversation.
        </p>
      </section>

      <section>
        <h2>5. How long we keep it</h2>
        <p>
          Listings stay in the database after they expire so sellers can see their own history, but they are
          hidden from public browsing once the travel or show time passes. Reports are kept while they are
          open and for a short period afterwards. Account records stay until you delete your account.
        </p>
        <p>
          Rate-limit counters expire within an hour, and are cleared within a day at most.
        </p>
      </section>

      <section>
        <h2>6. Your choices</h2>
        <ul>
          <li>Edit or delete any of your listings from your dashboard.</li>
          <li>Change your display name at any time.</li>
          <li>
            Delete your account and all your data yourself, from the bottom of your{" "}
            <a href="/dashboard" className="link">
              dashboard
            </a>
            . This removes your login, profile, listings and reports at once.
          </li>
          <li>
            Or{" "}
            <a href="mailto:sidharth.a3721@gmail.com" className="link">
              email us
            </a>{" "}
            and we will do it for you.
          </li>
        </ul>
      </section>

      <section>
        <h2>7. Cookies and storage</h2>
        <p>
          We set one session cookie when you sign in. It keeps you signed in for up to 30 days, is marked
          HttpOnly (page scripts cannot read it) and Secure (it only travels over HTTPS). Your light or dark
          choice is kept in your browser's local storage, not in a cookie. That is it — no advertising
          cookies, no cross-site trackers, no analytics that follow you around.
        </p>
      </section>

      <section>
        <h2>8. Service providers</h2>
        <p>
          Authentication and database hosting are handled by Supabase, and the site is hosted on Vercel. These
          providers process data on our behalf under their own terms and security practices.
        </p>
      </section>

      <section>
        <h2>9. Contact</h2>
        <p>
          Privacy questions or a data request:{" "}
          <a href="mailto:sidharth.a3721@gmail.com" className="link">
            email us
          </a>
          .
        </p>
      </section>
    </div>
  );
}
