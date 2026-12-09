-- ===========================================================================
-- PassOn KTR — database schema
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> Run.
-- It is safe to run again (everything is create-or-replace / if not exists).
--
-- Design notes
--  * WhatsApp numbers are protected with column-level grants, not just RLS:
--    the public site physically cannot select the `whatsapp` column. It is
--    released one listing at a time through a security-definer function.
--  * Moderation uses security-definer RPCs that re-check `is_admin()`, so the
--    browser never needs the service-role key.
--  * Listing expiry is a filter (event_at > now()), so expired passes vanish
--    from the feed without a cron job. Sellers still see their own history.
-- ===========================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Types are plain text + check constraints: easy to evolve, easy to seed.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) between 2 and 40),
  phone text,
  is_verified boolean not null default false,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  category text not null check (category in ('train', 'bus', 'movie', 'event')),
  route text not null check (char_length(route) between 2 and 160),
  event_at timestamptz not null,
  price integer not null default 0 check (price >= 0 and price <= 100000),
  note text check (note is null or char_length(note) <= 500),
  whatsapp text not null check (whatsapp ~ '^[0-9]{10,15}$'),
  status text not null default 'active' check (status in ('active', 'sold')),
  is_boosted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  reporter_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 120),
  details text check (details is null or char_length(details) <= 500),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  unique (listing_id, reporter_id)
);

create index if not exists listings_feed_idx on public.listings (status, event_at) where status = 'active';
create index if not exists listings_seller_idx on public.listings (seller_id, created_at desc);
create index if not exists listings_category_idx on public.listings (category, event_at);
create index if not exists reports_listing_idx on public.reports (listing_id);
create index if not exists reports_status_idx on public.reports (status, created_at desc);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- True when the current request belongs to a moderator.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false);
$$;

-- Timestamps
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists listings_touch_updated_at on public.listings;
create trigger listings_touch_updated_at
  before update on public.listings
  for each row execute function public.touch_updated_at();

-- Every new auth user gets a profile row.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_name text;
begin
  -- Google sign-in sends full_name/name; email sign-up sends display_name.
  base_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(new.email, 'student'), '@', 1)
  );
  base_name := left(base_name, 40);
  if char_length(base_name) < 2 then
    base_name := 'Student';
  end if;

  insert into public.profiles (id, display_name)
  values (new.id, base_name)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Moderation flags can only be changed by moderators, even if a grant slips.
create or replace function public.protect_profile_flags()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Only guard requests that come from the website. The SQL editor (postgres),
  -- the seed script (service_role) and moderators may change these flags.
  if current_user in ('anon', 'authenticated') and not public.is_admin() then
    new.is_admin := old.is_admin;
    new.is_verified := old.is_verified;
    new.phone := old.phone;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_flags on public.profiles;
create trigger profiles_protect_flags
  before update on public.profiles
  for each row execute function public.protect_profile_flags();

-- Posting rate limit: max 5 new listings per seller per rolling 24 hours.
create or replace function public.enforce_post_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  recent_count integer;
begin
  select count(*) into recent_count
  from public.listings l
  where l.seller_id = new.seller_id
    and l.created_at > now() - interval '24 hours';

  if recent_count >= 5 then
    raise exception 'Listing rate limit reached: at most 5 listings per 24 hours'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists listings_rate_limit on public.listings;
create trigger listings_rate_limit
  before insert on public.listings
  for each row execute function public.enforce_post_rate_limit();

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.reports enable row level security;

-- profiles: public read of safe columns (enforced by column grants below).
drop policy if exists "profiles are readable" on public.profiles;
create policy "profiles are readable"
  on public.profiles for select
  using (true);

drop policy if exists "users update their own profile" on public.profiles;
create policy "users update their own profile"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- listings
drop policy if exists "live listings are public" on public.listings;
create policy "live listings are public"
  on public.listings for select
  using (
    (status = 'active' and event_at > now())
    or seller_id = auth.uid()
    or public.is_admin()
  );

drop policy if exists "sellers create their own listings" on public.listings;
create policy "sellers create their own listings"
  on public.listings for insert
  to authenticated
  with check (seller_id = auth.uid());

drop policy if exists "sellers update their own listings" on public.listings;
create policy "sellers update their own listings"
  on public.listings for update
  to authenticated
  using (seller_id = auth.uid() or public.is_admin())
  with check (seller_id = auth.uid() or public.is_admin());

drop policy if exists "sellers delete their own listings" on public.listings;
create policy "sellers delete their own listings"
  on public.listings for delete
  to authenticated
  using (seller_id = auth.uid() or public.is_admin());

-- reports
drop policy if exists "reporters see their own reports" on public.reports;
create policy "reporters see their own reports"
  on public.reports for select
  to authenticated
  using (reporter_id = auth.uid() or public.is_admin());

drop policy if exists "users file reports" on public.reports;
create policy "users file reports"
  on public.reports for insert
  to authenticated
  with check (reporter_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Column-level grants: this is what keeps WhatsApp numbers private.
-- ---------------------------------------------------------------------------
revoke all on public.profiles from anon, authenticated;
grant select (id, display_name, is_verified, created_at) on public.profiles to anon, authenticated;
grant update (display_name) on public.profiles to authenticated;

revoke all on public.listings from anon, authenticated;
grant select (id, seller_id, title, category, route, event_at, price, note, status, is_boosted, created_at, updated_at)
  on public.listings to anon, authenticated;
grant insert (title, category, route, event_at, price, note, whatsapp, is_boosted, seller_id, status)
  on public.listings to authenticated;
grant update (title, category, route, event_at, price, note, whatsapp, status, is_boosted)
  on public.listings to authenticated;
grant delete on public.listings to authenticated;

revoke all on public.reports from anon, authenticated;
grant select (id, listing_id, reporter_id, reason, details, status, created_at) on public.reports to authenticated;
grant insert (listing_id, reason, details) on public.reports to authenticated;

-- ---------------------------------------------------------------------------
-- RPC: the signed-in user's own profile (includes admin flags)
-- ---------------------------------------------------------------------------
create or replace function public.get_my_profile()
returns public.profiles
language sql
stable
security definer
set search_path = public
as $$
  select * from public.profiles where id = auth.uid();
$$;

-- ---------------------------------------------------------------------------
-- RPC: release a seller's WhatsApp number to a signed-in buyer
-- ---------------------------------------------------------------------------
create or replace function public.get_seller_contact(p_listing_id uuid)
returns table (whatsapp text, title text)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Login required to contact a seller' using errcode = '42501';
  end if;

  return query
    select l.whatsapp, l.title
    from public.listings l
    where l.id = p_listing_id
      and l.status = 'active'
      and l.event_at > now();

  if not found then
    raise exception 'Listing unavailable' using errcode = 'P0002';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: the seller's own number, used to prefill the edit form
-- ---------------------------------------------------------------------------
create or replace function public.get_my_listing_whatsapp(p_listing uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select l.whatsapp
  from public.listings l
  where l.id = p_listing
    and (l.seller_id = auth.uid() or public.is_admin());
$$;

-- ---------------------------------------------------------------------------
-- RPC: moderation queue
-- ---------------------------------------------------------------------------
create or replace function public.admin_list_reports()
returns table (
  id uuid,
  listing_id uuid,
  listing_title text,
  reason text,
  details text,
  status text,
  created_at timestamptz,
  reporter_id uuid
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Moderators only' using errcode = '42501';
  end if;

  return query
    select r.id, r.listing_id, l.title, r.reason, r.details, r.status, r.created_at, r.reporter_id
    from public.reports r
    left join public.listings l on l.id = r.listing_id
    order by (r.status = 'open') desc, r.created_at desc
    limit 200;
end;
$$;

create or replace function public.admin_list_listings()
returns table (
  id uuid,
  title text,
  category text,
  route text,
  event_at timestamptz,
  price integer,
  status text,
  is_boosted boolean,
  created_at timestamptz,
  seller_id uuid,
  seller_name text,
  seller_whatsapp text,
  is_verified boolean,
  report_count bigint
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Moderators only' using errcode = '42501';
  end if;

  return query
    select
      l.id, l.title, l.category, l.route, l.event_at, l.price, l.status, l.is_boosted, l.created_at,
      l.seller_id, p.display_name, l.whatsapp, coalesce(p.is_verified, false),
      (select count(*) from public.reports r where r.listing_id = l.id)
    from public.listings l
    join public.profiles p on p.id = l.seller_id
    order by l.created_at desc
    limit 300;
end;
$$;

create or replace function public.admin_set_verified(p_seller uuid, p_verified boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Moderators only' using errcode = '42501';
  end if;

  update public.profiles set is_verified = p_verified where id = p_seller;
end;
$$;

create or replace function public.admin_remove_listing(p_listing uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Moderators only' using errcode = '42501';
  end if;

  delete from public.listings where id = p_listing;
end;
$$;

create or replace function public.admin_resolve_report(p_report uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Moderators only' using errcode = '42501';
  end if;

  if p_status not in ('open', 'resolved', 'dismissed') then
    raise exception 'Unknown report status' using errcode = '22023';
  end if;

  update public.reports set status = p_status where id = p_report;
end;
$$;

-- ---------------------------------------------------------------------------
-- Function permissions
-- ---------------------------------------------------------------------------
revoke all on function public.get_seller_contact(uuid) from public;
grant execute on function public.get_seller_contact(uuid) to authenticated;

revoke all on function public.get_my_profile() from public;
grant execute on function public.get_my_profile() to authenticated;

revoke all on function public.get_my_listing_whatsapp(uuid) from public;
grant execute on function public.get_my_listing_whatsapp(uuid) to authenticated;

revoke all on function public.admin_list_reports() from public;
grant execute on function public.admin_list_reports() to authenticated;

revoke all on function public.admin_list_listings() from public;
grant execute on function public.admin_list_listings() to authenticated;

revoke all on function public.admin_set_verified(uuid, boolean) from public;
grant execute on function public.admin_set_verified(uuid, boolean) to authenticated;

revoke all on function public.admin_remove_listing(uuid) from public;
grant execute on function public.admin_remove_listing(uuid) to authenticated;

revoke all on function public.admin_resolve_report(uuid, text) from public;
grant execute on function public.admin_resolve_report(uuid, text) to authenticated;

-- is_admin() must stay callable by anon because RLS policies on listings use it.
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Promote your first moderator (replace with your own login email):
--   update public.profiles set is_admin = true where id =
--     (select id from auth.users where email = 'you@example.com');
-- ---------------------------------------------------------------------------
