import 'server-only';
import nodemailer from 'nodemailer';
import { groups } from '@/data/groups';
import { getSupabase } from './db';
import { isAdmin } from './admin';
import { getUpcomingSessions } from './catalogue';
import { escapeHtml } from './security';

export const book = groups.find(group => group.id === 'outlive')!;
const series = { role: 'reader', group_id: book.id, session_id: 'saturdays-2027' };
const pending = ['new', 'contacted'];

export async function roster() {
  if (!await isAdmin()) return undefined;
  const { data, error } = await getSupabase()!.from('registrations')
    .select('id,name,email,status,created_at,confirmation_claimed_at').match(series)
    .in('status', [...pending, 'active']).order('created_at');
  return error ? null : data;
}

function credentials() {
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, '');
  return user && pass ? { user, pass } : undefined;
}

export function mailReady() { return !!credentials(); }

export function message(locale: string, now = Date.now()) {
  const venue = book.location + ', ' + book.address;
  const italian = locale === 'it';
  const [session] = getUpcomingSessions(book, now);
  const start = Date.parse(session.startsAt);
  const end = start + session.durationMinutes * 60000;
  const timeZone = 'Europe/Rome';
  const time = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' });
  const day = new Intl.DateTimeFormat(italian ? 'it-IT' : 'en-GB', {
    timeZone, year: 'numeric', month: 'long', day: 'numeric'
  }).format(start);
  const schedule = italian
    ? `Ogni sabato dalle ${time.format(start)} alle ${time.format(end)}, a partire dal ${day}.`
    : `Saturdays, ${time.format(start)}–${time.format(end)}, starting ${day}.`;
  const language = italian ? 'Gli incontri si svolgono in inglese.' : 'Meetings are in English.';
  const intro = italian
    ? 'Il tuo posto nel gruppo di lettura settimanale di Outlive è confermato. Non occorre iscriversi di nuovo.'
    : 'Your place in the weekly Outlive reading group is confirmed. No need to sign up again.';
  const closing = italian
    ? 'Se non puoi più partecipare, rispondi a questa email così potremo offrire il tuo posto a un’altra persona.'
    : 'If you can no longer join us, please reply to this email so we can offer your place to another reader.';
  const label = italian ? 'Aggiungi a Google Calendar' : 'Add to Google Calendar';
  // Use local wall time with a named zone so summer meetings stay at 15:30.
  const date = new Intl.DateTimeFormat('sv-SE', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
  const stamp = (ms: number) => date.format(ms).replaceAll('-', '') + 'T' + time.format(ms).replace(':', '') + '00';
  const calendar = 'https://calendar.google.com/calendar/render?' + new URLSearchParams({
    action: 'TEMPLATE', text: book.title + ' · Circolo del Libro', location: venue, details: language,
    dates: stamp(start) + '/' + stamp(end), ctz: timeZone, recur: 'RRULE:FREQ=WEEKLY;BYDAY=SA'
  });
  const when = schedule + ' ' + language;
  return {
    subject: italian ? 'Outlive · Il tuo posto è confermato' : 'Outlive · Your place is confirmed',
    text: [intro, when + '\n' + venue, label + '\n' + calendar, closing, 'Circolo del Libro'].join('\n\n'),
    html: `<div style="font:16px/1.6 Arial,sans-serif;color:#302821;max-width:560px">
      <p>${escapeHtml(intro)}</p>
      <p>${escapeHtml(when)}<br>${escapeHtml(venue)}</p>
      <p><a href="${escapeHtml(calendar)}" style="display:inline-block;padding:10px 20px;background:#285344;color:#fff;border-radius:24px;text-decoration:none;font-weight:bold">${label}</a></p>
      <p>${escapeHtml(closing)}</p>
      <p>Circolo del Libro</p>
    </div>`
  };
}

export async function confirmReader(id: string) {
  if (!await isAdmin()) return 'login';
  const auth = credentials();
  if (!auth || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id)) return 'unavailable';
  const db = getSupabase()!;
  const target = { ...series, id };
  // Only one request can claim a pending registration, including across instances.
  const claim = new Date().toISOString();
  const { data, error } = await db.from('registrations').update({ confirmation_claimed_at: claim })
    .match(target).in('status', pending).is('confirmation_claimed_at', null)
    .select('email,locale').maybeSingle();
  if (error || !data) return 'unavailable';

  let accepted = false;
  if (/^[A-Za-z0-9._%+'-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(data.email)) {
    try {
      const smtp = nodemailer.createTransport({ service: 'gmail', auth, connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000 });
      const result = await smtp.sendMail({
        from: { name: 'Circolo del Libro', address: auth.user },
        to: { name: '', address: data.email }, ...message(data.locale)
      });
      accepted = result.accepted.length === 1;
    } catch (error) {
      // A lost response after DATA could mean delivery. Keep the claim for review.
      const failure = error as { responseCode?: number; command?: string; code?: string };
      if (!failure.responseCode && failure.command !== 'CONN' && failure.code !== 'EAUTH') return 'review';
    }
  }
  const { data: saved } = await db.from('registrations').update({
    confirmation_claimed_at: null, ...(accepted ? { status: 'active' } : {})
  }).match({ ...target, confirmation_claimed_at: claim, email: data.email })
    .in('status', pending).select('id').maybeSingle();
  return !saved ? 'review' : accepted ? 'sent' : 'failed';
}
