import assert from 'node:assert/strict';
import test from 'node:test';
import headers from 'next/headers';
import nodemailer from 'nodemailer';
import { requestCode, verifyCode, signOut } from '../lib/admin';
import { confirmReader, message, roster } from '../lib/confirm';

test('calendar button matches the weekly Padova meeting in both email formats', () => {
  for (const [locale, now, date, closing] of [
    ['en', '2027-01-01', '20270116', 'offer your place to another reader'],
    ['it', '2027-03-30', '20270403', 'offrire il tuo posto']
  ]) {
    const { text, html } = message(locale, Date.parse(now));
    const link = text.match(/https:\/\/\S+/)![0];
    assert.ok(html.includes(link.replaceAll('&', '&amp;')));
    assert.ok(text.includes(closing) && html.includes(closing));
    const url = new URL(link);
    assert.equal(url.hostname, 'calendar.google.com');
    assert.equal(url.searchParams.get('dates'), date + 'T153000/' + date + 'T161500');
    assert.equal(url.searchParams.get('ctz'), 'Europe/Rome');
    assert.equal(url.searchParams.get('recur'), 'RRULE:FREQ=WEEKLY;BYDAY=SA');
    assert.match(url.searchParams.get('location')!, /Cafe Caffeine, Via Roma, 96/);
  }
});

test('private roster, single-use code and concurrent confirmations', async t => {
  Object.assign(process.env, {
    SUPABASE_URL: 'https://test.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'test-secret',
    NOTIFY_EMAIL: 'owner@example.invalid', RESEND_API_KEY: 'test',
    GMAIL_USER: 'club@example.invalid', GMAIL_APP_PASSWORD: 'test'
  });
  const jar = new Map<string, string>();
  t.mock.method(headers, 'cookies', async () => ({
    get: (name: string) => ({ value: jar.get(name) }), set: (name: string, value: string) => jar.set(name, value)
  }));
  const id = '00000000-0000-4000-8000-000000000001';
  const tokens = new Set<string>();
  let code = '', count = 0, claimed = false, active = false;
  const json = (v: unknown) => Response.json(v);
  t.mock.method(globalThis, 'fetch', async (input: string, init: RequestInit) => {
    const url = new URL(input);
    const body = JSON.parse(String(init.body || '{}'));
    if (url.hostname === 'api.resend.com') {
      assert.deepEqual(body.to, ['owner@example.invalid']);
      code = body.text.match(/\d{8}/)[0];
      return json({});
    }
    if (url.pathname.includes('consume_registration')) return json(true);
    const q = url.searchParams;
    if (url.pathname.endsWith('club_admin_access')) {
      const digest = q.get('digest')?.slice(3) || '';
      if (body.digest) tokens.add(body.digest);
      const found = tokens.has(digest);
      if (init.method === 'DELETE') tokens.delete(digest);
      return json(found ? [{ digest }] : []);
    }
    assert.equal(q.get('group_id'), 'eq.outlive');
    assert.equal(q.get('session_id'), 'eq.saturdays-2027');
    if (init.method === 'GET') return json([{id}]);
    assert.equal(q.get('id'), 'eq.' + id);
    if (body.confirmation_claimed_at) {
      assert.equal(q.get('confirmation_claimed_at'), 'is.null');
      if (claimed || active) return json([]);
      claimed = true;
      return json([{ email: 'reader@example.invalid', locale: 'it' }]);
    }
    active = body.status === 'active';
    claimed = false;
    return json([{id}]);
  });
  t.mock.method(nodemailer, 'createTransport', () => ({
    sendMail: async ({ to, subject }: {to: {address: string}; subject: string}) => {
      assert.equal(to.address, 'reader@example.invalid');
      assert.match(subject, /confermato/);
      count++;
      return { accepted: [to.address] };
    }
  }));
  assert.equal(await roster(), undefined);
  assert.equal(await confirmReader(id), 'login');
  await requestCode('other@example.invalid');
  assert.equal(code, '');
  await requestCode('owner@example.invalid');
  const challenge = [...jar.entries()][0];
  assert.equal(await verifyCode(code), true);
  jar.set(...challenge);
  assert.equal(await verifyCode(code), false);
  assert.deepEqual(await roster(), [{id}]);
  assert.deepEqual((await Promise.all([confirmReader(id), confirmReader(id)])).sort(), ['sent','unavailable']);
  assert.equal(count, 1);
  assert.equal(active, true);
  await signOut();
  assert.equal(await roster(), undefined);
});
