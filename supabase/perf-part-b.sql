-- ===========================================================================
-- PassOn — Part B performance migration (suggested, NOT run by the agent)
-- Run once in the Supabase SQL editor. Safe to run again (idempotent).
-- The agent did not run this file on the test project or on production.
--
-- 1. Feed indexes without the is_boosted column. perf.sql created the feed
--    indexes as (is_boosted desc, ...) because Boost used to rank the feed.
--    With BOOST_ENABLED = false the feed sorts only by event_at, created_at
--    or price, so these partial indexes match the real ORDER BY.
-- 2. Index for the dashboard's "sold or expired" split, which reads all of a
--    seller's rows ordered by created_at desc. The existing
--    listings_seller_idx (seller_id, created_at desc) already covers the
--    dashboard listing query, so no new index is needed there.
-- 3. Row level security policies that still call auth.uid() per row are
--    rewritten to use (select auth.uid()) so Postgres evaluates the value
--    once per statement.
--
-- No tables, columns or data change.
-- ===========================================================================

-- Feed: status = 'active' AND event_at > now(), ordered by event time.
create index if not exists listings_active_event_idx
  on public.listings (event_at asc)
  where status = 'active';

-- Same feed, sorted by recently posted.
create index if not exists listings_active_created_idx
  on public.listings (created_at desc)
  where status = 'active';

-- Same feed, sorted by lowest price.
create index if not exists listings_active_price_idx
  on public.listings (price asc)
  where status = 'active';

-- Category tab: status = 'active' AND category = ? with each sort order.
create index if not exists listings_active_category_event_idx
  on public.listings (category, event_at asc)
  where status = 'active';

create index if not exists listings_active_category_created_idx
  on public.listings (category, created_at desc)
  where status = 'active';

create index if not exists listings_active_category_price_idx
  on public.listings (category, price asc)
  where status = 'active';

-- Seller dashboard: the seller's own rows, newest first. Already present from
-- schema.sql, repeated here so this file is self-contained.
create index if not exists listings_seller_idx
  on public.listings (seller_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Policies: wrap auth.uid() and is_admin() in a scalar subquery (initPlan).
-- Semantics are unchanged. The listings and reports policies were already
-- rewritten in perf.sql; these are the remaining ones.
-- ---------------------------------------------------------------------------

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

-- Note: the old boost feed indexes from perf.sql
-- (listings_active_boost_event_idx, listings_active_boost_created_idx,
-- listings_active_boost_price_idx, listings_active_category_event_idx with
-- is_boosted) are not dropped here. They are unused by the feed now and can
-- be dropped in a later cleanup once no rollback to Boost is needed.
