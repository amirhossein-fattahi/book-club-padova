import { redirect } from 'next/navigation';
import { requestCode, verifyCode, signOut } from '@/lib/admin';
import { book, confirmReader, mailReady, roster } from '@/lib/confirm';
import Submit from './Submit';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Club admin', robots: { index: false, follow: false } };
const path = '/en/admin';

async function request(form: FormData) {
  'use server';
  await requestCode(String(form.get('email') || ''));
  redirect(path + '?result=code');
}
async function verify(form: FormData) {
  'use server';
  const ok = await verifyCode(String(form.get('code') || '').trim());
  redirect(ok ? path : path + '?result=retry');
}
async function logout() {
  'use server';
  await signOut();
  redirect(path);
}
async function confirm(form: FormData) {
  'use server';
  const result = await confirmReader(String(form.get('id')));
  redirect(path + '?result=' + result);
}

const feedback = new Map([
  ['sent', 'Place confirmed. Gmail accepted the email.'],
  ['review', 'Check Gmail Sent before taking further action. Delivery or saving could not be verified.'],
  ['failed', 'Email rejected. Check your Gmail settings and the reader address, then retry.'],
  ['unavailable', 'No email sent. Check the current registration status.']
]);

export default async function Admin({ searchParams }: { searchParams: Promise<{result?: string}> }) {
  const { result = '' } = await searchParams;
  const rows = await roster();
  const enteringCode = result === 'code' || result === 'retry';
  if (rows === undefined) return <section className="mx-auto max-w-md px-6 py-16">
    <h1 className="font-serif text-4xl">Admin sign-in</h1>
    <form className="my-6 space-y-4" action={enteringCode ? verify : request}>
      {enteringCode ? <>
        <p role="status">{result === 'retry' ? 'Invalid or expired code. Try again or request a new code.' : 'If the address matches the organizer, an eight-digit code will arrive by email. Use it here within 10 minutes.'}</p>
        <label className="block">Sign-in code<input className="mt-2 block w-full rounded-lg border p-3" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{8}" required /></label>
        <Submit>Sign in</Submit>
      </> : <>
        <label className="block">Organizer email<input className="mt-2 block w-full rounded-lg border p-3" type="email" name="email" autoComplete="email" required /></label>
        <Submit>Email me a code</Submit>
      </>}
    </form>
    {enteringCode && <a className="underline" href={path}>Start again</a>}
  </section>;
  const ready = mailReady();
  return <section className="mx-auto max-w-3xl space-y-6 px-5 py-10">
    <div className="flex items-center justify-between">
      <h1 className="font-serif text-4xl">{book.title}</h1>
      <form action={logout}><Submit>Sign out</Submit></form>
    </div>
    {!rows ? <p>Could not load registrations. Refresh to retry.</p> : <>
      <p>Saturdays · {rows.length} of {book.totalSeats} registered · {rows.filter(row => row.status === 'active').length} confirmed</p>
      {!ready && <aside className="rounded-xl border bg-white p-5">
        <h2 className="font-semibold">Connect Gmail to enable confirmations</h2>
        <p className="mt-2">Create a <a className="underline" href="https://myaccount.google.com/apppasswords" rel="noreferrer">Google app password</a> with two-step verification enabled. In Vercel → Settings → Environment Variables, set GMAIL_USER to the sending address and GMAIL_APP_PASSWORD to the app password for Production. Redeploy. Readers will see the sending address.</p>
      </aside>}
      {feedback.has(result) && <p role="status">{feedback.get(result)}</p>}
      {!rows.length && <p>No registrations yet.</p>}
      <ul className="divide-y rounded-xl border bg-white">
        {rows.map(row => <li key={row.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="min-w-0 break-words">
            <h2 className="font-semibold">{row.name}</h2>
            <p>{row.email}</p>
            <p className="text-sm">Registered {new Date(row.created_at).toLocaleDateString('en-GB', { timeZone: 'Europe/Rome' })}</p>
          </div>
          {row.status === 'active' ? <strong className="text-green-800">Confirmed</strong> :
            row.confirmation_claimed_at ? <span>Sending or awaiting review · Check Gmail Sent</span> :
            ready ? <form action={confirm}>
              <input type="hidden" name="id" value={row.id} />
              <Submit>Confirm &amp; email</Submit>
            </form> : <span>Pending</span>}
        </li>)}
      </ul>
    </>}
  </section>;
}
