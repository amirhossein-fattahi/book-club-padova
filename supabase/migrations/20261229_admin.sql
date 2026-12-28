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
