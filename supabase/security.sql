-- ===========================================================================
-- PassOn KTR — security addendum
-- Run after supabase/schema.sql. Safe to run again.
--
--  * rate_limits: a small counter table used by the app when Upstash Redis is
--    not configured. Writes go through consume_rate_limit(), so the browser
--    can never reset a counter or read another key.
--  * listings.status gains 'hidden', so a moderator can take a pass off the
--    board without losing the report history.
--  * delete_my_account() lets a signed-in user erase their own data.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- 1. Rate limit counters
-- ---------------------------------------------------------------------------
create table if not exists public.rate_limits (
  key text primary key,
  count integer not null default 0 check (count >= 0),
  expires_at timestamptz not null
);

create index if not exists rate_limits_expires_idx on public.rate_limits (expires_at);

alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;

-- Returns the number of calls still allowed in the window. A negative number
-- means the caller is over the limit.
create or replace function public.consume_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  current_count integer;
begin
  if p_key is null or char_length(p_key) < 3 or char_length(p_key) > 200 then
    raise exception 'Invalid rate limit key' using errcode = '22023';
  end if;
  if p_limit < 1 or p_window_seconds < 1 then
    raise exception 'Invalid rate limit rule' using errcode = '22023';
  end if;

  insert into public.rate_limits as rl (key, count, expires_at)
  values (p_key, 1, now() + make_interval(secs => p_window_seconds))
  on conflict (key) do update
    set count = case when rl.expires_at <= now() then 1 else rl.count + 1 end,
        expires_at = case
          when rl.expires_at <= now() then now() + make_interval(secs => p_window_seconds)
          else rl.expires_at
        end
  returning rl.count into current_count;

  -- Housekeeping: drop stale rows now and then, without a cron job.
  if random() < 0.02 then
    delete from public.rate_limits where expires_at < now() - interval '1 day';
  end if;

  return p_limit - current_count;
end;
$$;

revoke all on function public.consume_rate_limit(text, integer, integer) from public;
grant execute on function public.consume_rate_limit(text, integer, integer) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Hidden listings
-- ---------------------------------------------------------------------------
alter table public.listings drop constraint if exists listings_status_check;
alter table public.listings
  add constraint listings_status_check check (status in ('active', 'sold', 'hidden'));

create index if not exists listings_hidden_idx on public.listings (status) where status = 'hidden';

create or replace function public.admin_set_listing_status(p_listing uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Moderators only' using errcode = '42501';
  end if;
  if p_status not in ('active', 'hidden') then
    raise exception 'Unknown listing status' using errcode = '22023';
  end if;

  update public.listings
  set status = p_status
  where id = p_listing
    and status in ('active', 'hidden');
end;
$$;

revoke all on function public.admin_set_listing_status(uuid, text) from public;
grant execute on function public.admin_set_listing_status(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Delete my account and data
--    Removes the profile (cascades to listings and reports) and the auth user.
-- ---------------------------------------------------------------------------
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Login required' using errcode = '42501';
  end if;

  delete from public.profiles where id = uid;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;
