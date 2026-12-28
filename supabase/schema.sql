-- Circolo del Libro — database schema
-- Legacy form tables are retained below; the current site writes to registrations.
-- Paste this into the Supabase SQL Editor (Dashboard → SQL Editor → New query → Run).

-- Readers who joined a reading circle.
create table if not exists public.group_signups (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  group_id    text not null,
  group_title text not null,
  name        text not null,
  email       text not null,
  phone       text not null,
  locale      text not null default 'en'
);

-- People applying to lead a new circle.
create table if not exists public.facilitator_applications (
  id             uuid primary key default gen_random_uuid(),
  created_at     timestamptz not null default now(),
  name           text not null,
  email          text not null,
  book_title     text not null,
  book_author    text not null,
  motivation     text not null,
  preferred_day  text not null,
  preferred_time text,
  locale         text not null default 'en'
);

-- Enable Row Level Security. The app writes with the service-role key (which
-- bypasses RLS), so no public policies are needed — this keeps the tables
-- private and readable only from your Supabase dashboard.
alter table public.group_signups            enable row level security;
alter table public.facilitator_applications enable row level security;

-- Current recruitment storage follows below. Existing legacy rows stay private.
-- Additive recruitment migration. Safe to rerun; existing registrations are preserved.
-- Run with the Supabase SQL Editor. The app uses its server-only service-role key.

create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  role text not null check (role in ('reader', 'facilitator', 'cohost', 'outreach', 'venue')),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  email text not null check (char_length(email) <= 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  email_normalized text generated always as (lower(btrim(email))) stored,
  phone text not null default '' check (char_length(phone) <= 40),
  meeting_language text not null check (meeting_language in ('it', 'en', 'either')),
  availability text not null default '' check (char_length(availability) <= 300),
  book_title text not null default '' check (char_length(book_title) <= 200),
  book_author text not null default '' check (char_length(book_author) <= 160),
  motivation text not null default '' check (char_length(motivation) <= 1500),
  locale text not null check (locale in ('it', 'en')),
  status text not null default 'new' check (status in ('new', 'contacted', 'active', 'withdrawn')),
  privacy_notice_version text not null check (char_length(privacy_notice_version) between 1 and 40)
);
-- Session-aware duplicate protection is installed by the upgrade below.
create index if not exists registrations_created_at_idx on public.registrations (created_at desc);

alter table public.registrations enable row level security;
revoke all on table public.registrations from public, anon, authenticated;
grant select, insert, update, delete on table public.registrations to service_role;
-- No anon/authenticated policies: public callers cannot read or write contact data.

create table if not exists public.registration_rate_limits (
  key text primary key check (key ~ '^(email|ip):[a-f0-9]{64}$'),
  window_start timestamptz not null,
  attempts integer not null check (attempts > 0)
);
create index if not exists registration_rate_limits_window_idx on public.registration_rate_limits (window_start);
alter table public.registration_rate_limits enable row level security;
revoke all on table public.registration_rate_limits from public, anon, authenticated;
grant select, insert, update, delete on table public.registration_rate_limits to service_role;

-- Each row is HMAC keyed; raw IP addresses/emails are never stored here.
-- The atomic upsert works across multiple Vercel instances and concurrent requests.
create or replace function public.consume_registration_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_window timestamptz;
  v_attempts integer;
begin
  if p_key !~ '^(email|ip):[a-f0-9]{64}$' or p_limit not between 1 and 1000 or p_window_seconds not between 60 and 3600 then
    raise exception 'INVALID_RATE_LIMIT_ARGUMENT';
  end if;
  v_window := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  delete from public.registration_rate_limits where window_start < now() - interval '24 hours';
  insert into public.registration_rate_limits as limits (key, window_start, attempts)
    values (p_key, v_window, 1)
    on conflict (key) do update
      set window_start = excluded.window_start,
          attempts = case when limits.window_start = excluded.window_start
            then least(limits.attempts + 1, p_limit + 1) else 1 end
    returning attempts into v_attempts;
  return v_attempts <= p_limit;
end;
$$;
revoke all on function public.consume_registration_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_registration_rate_limit(text, integer, integer) to service_role;

-- A read-only diagnostic; unlike the rate limiter, this never changes a row.
create or replace function public.registration_storage_health()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select to_regclass('public.registrations') is not null
    and to_regclass('public.registrations_email_role_unique') is not null
    and to_regclass('public.registration_rate_limits') is not null
    and to_regprocedure('public.consume_registration_rate_limit(text,integer,integer)') is not null
    and exists (select 1 from pg_catalog.pg_class where oid = to_regclass('public.registrations') and relrowsecurity)
    and exists (select 1 from pg_catalog.pg_class where oid = to_regclass('public.registration_rate_limits') and relrowsecurity);
$$;
revoke all on function public.registration_storage_health() from public, anon, authenticated;
grant execute on function public.registration_storage_health() to service_role;

-- Add group/session context without changing or deleting existing registrations.
-- Apply after 20261011_recruitment.sql, immediately before publishing this release.
-- Session requests are unique per person/role/session; narrator proposals per book.
-- A saved request is not an automatic booking.
begin;

alter table public.registrations
  add column if not exists group_id text not null default '',
  add column if not exists session_id text not null default '';

do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'public.registrations'::regclass
      and conname = 'registrations_group_session_context'
  ) then
    alter table public.registrations add constraint registrations_group_session_context
      check (
        (group_id = '' and session_id = '')
        or (role = 'reader' and char_length(group_id) between 1 and 100
          and char_length(session_id) between 1 and 100)
      );
  end if;
end;
$$;

create unique index if not exists registrations_email_role_session_unique
  on public.registrations (email_normalized, role, group_id, session_id,
    (case when role = 'facilitator' then lower(btrim(book_title)) else '' end),
    (case when role = 'facilitator' then lower(btrim(book_author)) else '' end));
-- Replace the older, broader rule only after the new rule exists.
drop index if exists public.registrations_email_role_unique;

alter table public.registrations enable row level security;
revoke all on table public.registrations from public, anon, authenticated;
grant select, insert, update, delete on table public.registrations to service_role;

create or replace function public.registration_storage_health()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select to_regclass('public.registrations') is not null
    and to_regclass('public.registrations_email_role_session_unique') is not null
    and to_regclass('public.registrations_email_role_unique') is null
    and to_regclass('public.registration_rate_limits') is not null
    and to_regprocedure('public.consume_registration_rate_limit(text,integer,integer)') is not null
    and exists (select 1 from pg_catalog.pg_attribute where attrelid = to_regclass('public.registrations') and attname = 'group_id' and attnotnull and not attisdropped)
    and exists (select 1 from pg_catalog.pg_attribute where attrelid = to_regclass('public.registrations') and attname = 'session_id' and attnotnull and not attisdropped)
    and exists (select 1 from pg_catalog.pg_class where oid = to_regclass('public.registrations') and relrowsecurity)
    and exists (select 1 from pg_catalog.pg_class where oid = to_regclass('public.registration_rate_limits') and relrowsecurity);
$$;
revoke all on function public.registration_storage_health() from public, anon, authenticated;
grant execute on function public.registration_storage_health() to service_role;

commit;

-- One request covers every meeting of a weekly group. Only the server
-- supplies the validated catalogue data and capacity. No table changes.
create or replace function public.register_weekly_reader(p_registration jsonb, p_capacity integer)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  r public.registrations;
begin
  r := jsonb_populate_record(null::public.registrations, p_registration);
  if p_capacity is null or p_capacity not between 1 and 100
    or r.role is distinct from 'reader' or coalesce(r.group_id, '') = ''
    or coalesce(r.session_id, '') = '' then
    raise exception 'INVALID_WEEKLY_REQUEST';
  end if;

  -- Serialize the duplicate check, count and write across server instances.
  perform pg_advisory_xact_lock(hashtextextended('weekly:' || r.group_id, 0));
  if exists (select 1 from public.registrations
      where group_id = r.group_id and status <> 'withdrawn'
        and email_normalized = lower(btrim(r.email))) then
    return 'duplicate';
  end if;
  if (select count(*) from public.registrations
      where group_id = r.group_id and status <> 'withdrawn') >= p_capacity then
    return 'full';
  end if;

  -- The existing unique index also covers withdrawals. A returning reader
  -- can explicitly request their place again if there is still room.
  update public.registrations
    set name = r.name, email = r.email, phone = r.phone, locale = r.locale,
        meeting_language = r.meeting_language, book_title = r.book_title,
        book_author = r.book_author, privacy_notice_version = r.privacy_notice_version,
        status = 'new', created_at = now()
    where group_id = r.group_id and session_id = r.session_id
      and email_normalized = lower(btrim(r.email)) and status = 'withdrawn';
  if not found then
    insert into public.registrations
      (role, group_id, session_id, name, email, phone, meeting_language,
       book_title, book_author, locale, privacy_notice_version)
    values
      ('reader', r.group_id, r.session_id, r.name, r.email, r.phone, r.meeting_language,
       r.book_title, r.book_author, r.locale, r.privacy_notice_version);
  end if;
  return 'submitted';
end;
$$;
revoke all on function public.register_weekly_reader(jsonb, integer) from public, anon, authenticated;
grant execute on function public.register_weekly_reader(jsonb, integer) to service_role;

-- Single-use email codes and revocable browser sessions. Only digests are stored.
create table if not exists public.club_admin_access (
  digest text primary key,
  kind text not null check (kind in ('code','session')),
  expires_at timestamptz not null
);
alter table public.club_admin_access enable row level security;
revoke all on public.club_admin_access from public, anon, authenticated;
grant select, insert, delete on public.club_admin_access to service_role;

alter table public.registrations add column if not exists confirmation_claimed_at timestamptz;
