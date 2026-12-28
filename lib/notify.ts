import 'server-only';
import type { Registration } from './registrations';
import { escapeHtml } from './security';
import { findJoinableSession } from './catalogue';

/** Organizer alerts are optional. A failed alert never changes a saved request. */
export async function notifyNewRegistration(registration: Registration): Promise<void> {
  const selected = registration.group_id ? findJoinableSession(registration.group_id, registration.session_id) : undefined;
  const category = selected?.group.weekly ? 'Weekly group join request' : registration.group_id ? 'Session join request' : registration.role === 'facilitator' ? 'Narrator book proposal' : 'New group updates request';
  const entries: Array<[string, string]> = [
    ['Request', category], ['Role', registration.role === 'facilitator' ? 'narrator' : registration.role],
    ['Group ID', registration.group_id], ['Session ID', registration.session_id],
    ['Session time', selected?.session.startsAt ?? ''],
    ['Name', registration.name], ['Email', registration.email],
    ['Phone (optional)', registration.phone], ['Meeting language', registration.meeting_language],
    ['Availability', registration.availability], ['Book', registration.book_title],
    ['Author', registration.book_author], ['Message', registration.motivation], ['Site language', registration.locale]
  ];
  const html = `<h2>${escapeHtml(category)}</h2><p>Please review the request and respond to the applicant. Attendance is confirmed by email.</p><table>${entries.map(([label, value]) => `<tr><th style="text-align:left;padding:4px 12px 4px 0">${escapeHtml(label)}</th><td style="white-space:pre-wrap">${escapeHtml(value || '—')}</td></tr>`).join('')}</table>`;
  await deliver(category, html, 'Please review the request and respond to the applicant.\n\n' +
    entries.map(([label, value]) => `${label}: ${value || '—'}`).join('\n'));
}

export function alertsEnabled() {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.NOTIFY_EMAIL?.trim());
}

export async function sendContact(email: string, message: string) {
  const text = `From: ${email}\n\n${message}`;
  return deliver('Contact', '<pre>' + escapeHtml(text) + '</pre>', text);
}

export function sendAdminCode(code: string) {
  const message = 'Your admin sign-in code is ' + code + '. It expires in 10 minutes. Never share this code.';
  return deliver('Admin sign-in', '<p>' + message + '</p>', message);
}

async function deliver(category: string, html: string, text: string) {
  const key = process.env.RESEND_API_KEY?.trim();
  const recipient = process.env.NOTIFY_EMAIL?.trim();
  if (!key || !recipient) return false;
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.NOTIFY_FROM?.trim() || 'Circolo del Libro <onboarding@resend.dev>',
        to: [recipient], subject: `Circolo del Libro: ${category}`, html,
        text
      }),
      signal: AbortSignal.timeout(5000)
    });
    // Do not log recipients, submitted content, or provider response bodies.
    if (!response.ok) console.error('[notify] Organizer alert rejected.', { status: response.status });
    return response.ok;
  } catch { console.error('[notify] Organizer alert unavailable.'); return false; }
}
