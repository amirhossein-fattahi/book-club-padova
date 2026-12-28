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
