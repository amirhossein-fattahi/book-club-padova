'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { contactAction } from '@/app/actions';
import TurnstileWidget from './TurnstileWidget';

export default function ContactForm() {
  const t = useTranslations('Contact');
  const [token, setToken] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState('idle');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setStatus('pending');
    const sent = await contactAction(data).catch(() => false);
    setStatus(sent ? 'sent' : 'error');
    setToken('');
    setAttempt(a => a + 1);
  }

  if (status === 'sent') return <p role="status" className="mt-6 font-semibold text-forest-700">{t('sent')}</p>;
  const busy = status === 'pending';
  const field = 'mt-2 block w-full rounded-lg border border-clay-200 bg-white p-3';
  return (
    <form onSubmit={submit} className="mt-6 space-y-4 rounded-2xl border border-clay-100 bg-white p-5 shadow-card">
      <label className="block">Email<input className={field} name="email" type="email" autoComplete="email" required maxLength={254} /></label>
      <label className="block">{t('message')}<textarea className={field} name="message" rows={4} required maxLength={1500} /></label>
      <input type="hidden" name="cf-turnstile-response" value={token} />
      <input className="hidden" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <TurnstileWidget resetKey={attempt} onTokenChange={setToken} />
      {status === 'error' && <p role="alert" className="text-sm text-red-700">{t('failed')}</p>}
      <button type="submit" disabled={busy || Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() && !token)} className="rounded-full bg-forest-700 px-5 py-3 font-semibold text-white disabled:opacity-60">
        {busy ? '…' : t('send')}
      </button>
    </form>
  );
}
