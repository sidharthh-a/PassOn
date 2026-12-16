-- ===========================================================================
-- PassOn KTR — performance migration
-- Run once in the Supabase SQL editor. Safe to run again (idempotent).
-- Not applied automatically by the app.
--
-- 1. Indexes for the feed's filters and ordering.
-- 2. Row level security policies rewritten so auth.uid() and is_admin() are
--    evaluated once per query, not once per row.
--
-- No columns or tables change. The route filter uses ILIKE '%city%' on the
-- existing listings.route text column, so that is indexed with pg_trgm too.
-- ===========================================================================

create extension if not exists pg_trgm;

-- Feed: status = 'active' AND event_at > now(), ordered by boosted then date.
create index if not exists listings_active_boost_event_idx
  on public.listings (is_boosted desc, event_at asc)
  where status = 'active';

-- Same feed, sorted by newest first.
create index if not exists listings_active_boost_created_idx
  on public.listings (is_boosted desc, created_at desc)
  where status = 'active';

-- Same feed, sorted by lowest price.
create index if not exists listings_active_boost_price_idx
  on public.listings (is_boosted desc, price asc)
  where status = 'active';

-- Category tab: status = 'active' AND category = ? ordered by date.
create index if not exists listings_active_category_event_idx
  on public.listings (category, is_boosted desc, event_at asc)
  where status = 'active';

-- Search and From/To filters use ILIKE '%term%'.
create index if not exists listings_route_trgm_idx
  on public.listings using gin (route gin_trgm_ops);
create index if not exists listings_title_trgm_idx
  on public.listings using gin (title gin_trgm_ops);
create index if not exists listings_note_trgm_idx
  on public.listings using gin (note gin_trgm_ops);

-- ---------------------------------------------------------------------------
-- Policies: wrap auth.uid() and is_admin() in a scalar subquery so Postgres
-- runs each one once per statement (an initPlan) instead of per row.
-- Semantics are unchanged.
-- ---------------------------------------------------------------------------

drop policy if exists "live listings are public" on public.listings;
create policy "live listings are public"
  on public.listings for select
  using (
    (status = 'active' and event_at > now())
    or seller_id = (select auth.uid())
    or (select public.is_admin())
  );

drop policy if exists "sellers create their own listings" on public.listings;
create policy "sellers create their own listings"
  on public.listings for insert
  to authenticated
  with check (seller_id = (select auth.uid()));

drop policy if exists "sellers update their own listings" on public.listings;
create policy "sellers update their own listings"
  on public.listings for update
  to authenticated
  using (seller_id = (select auth.uid()) or (select public.is_admin()))
  with check (seller_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "sellers delete their own listings" on public.listings;
create policy "sellers delete their own listings"
  on public.listings for delete
  to authenticated
  using (seller_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "users update their own profile" on public.profiles;
create policy "users update their own profile"
  on public.profiles for update
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

drop policy if exists "reporters see their own reports" on public.reports;
create policy "reporters see their own reports"
  on public.reports for select
  to authenticated
  using (reporter_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "users file reports" on public.reports;
create policy "users file reports"
  on public.reports for insert
  to authenticated
  with check (reporter_id = (select auth.uid()));
