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
