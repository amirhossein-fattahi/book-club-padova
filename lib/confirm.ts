import 'server-only';
import nodemailer from 'nodemailer';
import { groups } from '@/data/groups';
import { getSupabase } from './db';
import { isAdmin } from './admin';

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

export function message(locale: string) {
  const venue = book.location + ', ' + book.address;
  const italian = locale === 'it';
  return italian ? {
    subject: 'Outlive · Il tuo posto è confermato',
    text: 'Il tuo posto nel gruppo di lettura settimanale di Outlive è confermato. Non occorre iscriversi di nuovo.\n\nOgni sabato dalle 15:30 alle 16:15, a partire dal 16 gennaio 2027. Gli incontri si svolgono in inglese.\n' + venue + '\n\nSe non puoi più partecipare, rispondi a questa email.\nCircolo del Libro'
  } : {
    subject: 'Outlive · Your place is confirmed',
    text: 'Your place in the weekly Outlive reading group is confirmed. No need to sign up again.\n\nSaturdays, 15:30–16:15, starting 16 January 2027. Meetings are in English.\n' + venue + '\n\nIf you can no longer join us, please reply to this email.\nCircolo del Libro'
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
