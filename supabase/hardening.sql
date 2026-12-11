-- ===========================================================================
-- PassOn KTR — hardening migration
-- Run after supabase/schema.sql and supabase/security.sql. Safe to run again.
--
-- Fixes from the security review:
--   1. Every function in public must not be callable by anon without a reason.
--      Supabase's default privileges granted EXECUTE to anon on all of them.
--   2. consume_rate_limit now returns the exact Retry-After value.
--   3. delete_my_account removes listings and reports explicitly, then the
--      auth user, and only signed-in users may call it.
--   4. Index for the per-day report count.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- 1. Function privileges
--    Revoke the default anon/public grant from every public function, then
--    grant back only what the site needs.
-- ---------------------------------------------------------------------------
do $$
declare
  fn record;
begin
  for fn in
    select p.oid::regprocedure as signature
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
  loop
    execute format('revoke all on function %s from public', fn.signature);
    execute format('revoke all on function %s from anon', fn.signature);
  end loop;
end;
$$;

-- Needed by RLS policies, so anon must be able to call it.
grant execute on function public.is_admin() to anon, authenticated;

-- Pre-sign-in rate limiting runs with the anon key, so these stay open.
-- They can only add to a counter; they cannot read, reset or list keys.
grant execute on function public.consume_rate_limit(text, integer, integer) to anon, authenticated;

-- Signed-in only.
grant execute on function public.get_my_profile() to authenticated;
grant execute on function public.get_my_listing_whatsapp(uuid) to authenticated;
grant execute on function public.get_seller_contact(uuid) to authenticated;
grant execute on function public.delete_my_account() to authenticated;
grant execute on function public.admin_list_reports() to authenticated;
grant execute on function public.admin_list_listings() to authenticated;
grant execute on function public.admin_set_verified(uuid, boolean) to authenticated;
grant execute on function public.admin_remove_listing(uuid) to authenticated;
grant execute on function public.admin_resolve_report(uuid, text) to authenticated;
grant execute on function public.admin_set_listing_status(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 2a. Original counter RPC, unchanged. The live production build still reads
--     this integer reply, so it must keep working until main is redeployed.
-- ---------------------------------------------------------------------------
drop function if exists public.consume_rate_limit(text, integer, integer);

create function public.consume_rate_limit(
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

  if random() < 0.02 then
    delete from public.rate_limits where expires_at < now() - interval '1 day';
  end if;

  return p_limit - current_count;
end;
$$;

revoke all on function public.consume_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, integer, integer) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2b. Rate limit RPC with an exact Retry-After.
--    consume_rate_limit() keeps its original integer reply because the live
--    production build still reads it. The site uses consume_rate_limit_v2(),
--    which adds the exact seconds left in the window.
-- ---------------------------------------------------------------------------
create or replace function public.consume_rate_limit_v2(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  current_count integer;
  window_end timestamptz;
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
  returning rl.count, rl.expires_at into current_count, window_end;

  -- Housekeeping: drop stale rows now and then, without a cron job.
  if random() < 0.02 then
    delete from public.rate_limits where expires_at < now() - interval '1 day';
  end if;

  return jsonb_build_object(
    'remaining', p_limit - current_count,
    'retry_after', greatest(0, ceil(extract(epoch from (window_end - now())))::integer)
  );
end;
$$;

revoke all on function public.consume_rate_limit_v2(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit_v2(text, integer, integer) to anon, authenticated;

-- A successful sign-in clears the per-address bucket, so noise from an
-- attacker cannot keep the real owner locked out for the whole window.
create or replace function public.clear_rate_limit(p_key text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.rate_limits where key = p_key;
end;
$$;

revoke all on function public.clear_rate_limit(text) from public, anon, authenticated;
-- Only a signed-in session may forget a bucket; anon could otherwise wipe it.
grant execute on function public.clear_rate_limit(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Delete my account
--    Runs as the owner, so RLS is bypassed, but it reads the caller from
--    auth.uid() only — there is no parameter that names another user.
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

  delete from public.reports where reporter_id = uid;
  delete from public.listings where seller_id = uid;
  delete from public.profiles where id = uid;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Per-day report count index
-- ---------------------------------------------------------------------------
create index if not exists reports_reporter_created_idx
  on public.reports (reporter_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 5. Trigger helper: pin search_path (security advisor warning)
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. WhatsApp length is already enforced by listings_whatsapp_check
--    (^[0-9]{10,15}$). Add an explicit length guard for clarity.
-- ---------------------------------------------------------------------------
alter table public.listings drop constraint if exists listings_whatsapp_length;
alter table public.listings
  add constraint listings_whatsapp_length
  check (char_length(whatsapp) between 10 and 15);
