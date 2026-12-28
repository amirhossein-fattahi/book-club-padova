import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRecruitmentHandler, FIELD_LIMITS, PRIVACY_NOTICE_VERSION, REGISTRATION_ROLES, RegistrationStorageError, validateRegistration, type Registration } from '../lib/registrations';
import { findJoinableSession } from '../lib/catalogue';
import type { BookGroup } from '../data/groups';

function form(values: Record<string, string> = {}): FormData {
  const data = new FormData();
  for (const [field, value] of Object.entries({ name: 'Test Reader', email: 'TEST@example.invalid', role: 'reader', meetingLanguage: 'either', locale: 'it', ...values })) data.set(field, value);
  return data;
}

const now = Date.parse('2026-10-22T12:00:00Z');
const testGroup: BookGroup = {
  id: 'test-circle', title: 'Test Book', author: 'Test Author', genre: 'classic',
  facilitator: 'Test Narrator', description: 'A test-only circle.', location: 'Test Café',
  address: 'Test address', meetingLanguage: 'en', totalSeats: 8,
  confirmed: true, enrollment: 'open', cover: ['#123456', '#654321'],
  sessions: [
    { id: 'first-session', startsAt: '2026-11-01T18:00:00+01:00', durationMinutes: 60 },
    { id: 'second-session', startsAt: '2026-11-08T18:00:00+01:00', durationMinutes: 60 }
  ]
};
const resolveTestSession: typeof findJoinableSession = (groupId, sessionId) => findJoinableSession(groupId, sessionId, now, [testGroup]);

test('last-place races show the full message and never send a success notification', async () => {
  let alerts = 0;
  const submit = createRecruitmentHandler({
    checkConfiguration: () => null, verifyCaptcha: async () => true, consumeRateLimit: async () => true,
    save: async () => 'full', notify: async () => { alerts++; }, resolveSession: resolveTestSession
  });
  const result = await submit(form({ groupId: 'test-circle', sessionId: 'first-session' }));
  assert.equal(result.status, 'error');
  assert.equal(result.error, 'full');
  assert.equal(alerts, 0);
});

test('supported roles normalize email and stamp the current notice version', () => {
  for (const role of REGISTRATION_ROLES) {
    const { registration, fieldErrors } = validateRegistration(form({ role, ...(role === 'facilitator' ? { bookTitle: 'A book proposal' } : {}) }));
    assert.deepEqual(fieldErrors, {});
    assert.equal(registration?.email, 'test@example.invalid');
    assert.equal(registration?.phone, '');
    assert.equal(registration?.privacy_notice_version, PRIVACY_NOTICE_VERSION);
    assert.equal(registration?.role, role);
    assert.equal(registration?.group_id, '');
    assert.equal(registration?.session_id, '');
  }
});

test('narrator proposals require a book title but not an author or phone', () => {
  const missingBook = validateRegistration(form({ role: 'facilitator' }));
  assert.equal(missingBook.registration, undefined);
  assert.equal(missingBook.fieldErrors.bookTitle, 'required');
  const proposal = validateRegistration(form({ role: 'facilitator', bookTitle: 'A book to narrate' }));
  assert.equal(proposal.registration?.book_title, 'A book to narrate');
  assert.equal(proposal.registration?.book_author, '');
  assert.equal(proposal.registration?.phone, '');
});

test('session requests derive book and language from the published catalogue', () => {
  const result = validateRegistration(form({
    groupId: 'test-circle', sessionId: 'first-session', meetingLanguage: 'forged',
    bookTitle: 'Forged book', bookAuthor: 'Forged author'
  }), resolveTestSession);
  assert.deepEqual(result.fieldErrors, {});
  assert.equal(result.registration?.group_id, 'test-circle');
  assert.equal(result.registration?.session_id, 'first-session');
  assert.equal(result.registration?.meeting_language, 'en');
  assert.equal(result.registration?.book_title, 'Test Book');
  assert.equal(result.registration?.book_author, 'Test Author');
});

test('incomplete, forged, past, full and unpublished sessions are rejected before CAPTCHA or writes', async () => {
  let captchaCalls = 0;
  let writes = 0;
  const blockedGroups = [
    testGroup,
    { ...testGroup, confirmed: false },
    { ...testGroup, enrollment: 'full' as const },
    { ...testGroup, enrollment: 'closed' as const },
    { ...testGroup, sessions: [{ ...testGroup.sessions[0], startsAt: '2026-10-01T18:00:00+02:00' }] }
  ];
  for (const group of blockedGroups) {
    const handle = createRecruitmentHandler({
      checkConfiguration: () => null,
      verifyCaptcha: async () => { captchaCalls++; return true; }, consumeRateLimit: async () => true,
      save: async () => { writes++; return 'submitted'; }, notify: async () => undefined,
      resolveSession: (groupId, sessionId) => findJoinableSession(groupId, sessionId, now, [group])
    });
    const contexts: Array<Record<string, string>> = group === testGroup ? [
      { groupId: 'test-circle' }, { sessionId: 'first-session' },
      { groupId: 'forged-circle', sessionId: 'first-session' },
      { groupId: 'test-circle', sessionId: 'forged-session' },
      { role: 'facilitator', bookTitle: 'Proposal', groupId: 'test-circle', sessionId: 'first-session' }
    ] : [{ groupId: 'test-circle', sessionId: 'first-session' }];
    for (const context of contexts) {
      const result = await handle(form(context));
      assert.equal(result.error, 'invalid');
      assert.equal(result.fieldErrors?.groupId, 'invalid');
      assert.equal(result.fieldErrors?.sessionId, 'invalid');
    }
  }
  assert.equal(captchaCalls, 0);
  assert.equal(writes, 0);
});

test('forged enums, bad contacts, files and overlong text are rejected with bounded echoes', () => {
  const invalid = form({ role: 'admin', locale: 'fr', meetingLanguage: 'all', email: 'x@', phone: 'abc', why: 'x'.repeat(1501) });
  invalid.set('name', new Blob(['x']), 'not-a-name.txt');
  invalid.set('cf-turnstile-response', 'never-echo-this');
  const result = validateRegistration(invalid);
  assert.equal(result.registration, undefined);
  for (const field of ['role', 'locale', 'meetingLanguage', 'email', 'phone', 'name']) assert.equal(result.fieldErrors[field], 'invalid');
  assert.equal(result.fieldErrors.why, 'tooLong');
  assert.equal(result.fields.why.length, FIELD_LIMITS.why);
  assert.equal(result.fields['cf-turnstile-response'], undefined);
});

test('field validation happens before CAPTCHA so corrections do not consume a token', async () => {
  let verifications = 0;
  const handle = createRecruitmentHandler({
    checkConfiguration: () => null,
    verifyCaptcha: async () => { verifications++; return true; },
    consumeRateLimit: async () => true,
    save: async () => 'submitted', notify: async () => undefined
  });
  const result = await handle(form({ email: 'bad' }));
  assert.equal(result.error, 'invalid');
  assert.equal(result.fields?.name, 'Test Reader');
  assert.equal(verifications, 0);
});

test('honeypot does not persist, notify or verify', async () => {
  const unexpected = async (): Promise<never> => { throw Error('Should not be called'); };
  const handle = createRecruitmentHandler({ checkConfiguration: () => null, verifyCaptcha: unexpected, consumeRateLimit: unexpected, save: unexpected, notify: unexpected });
  assert.deepEqual(await handle(form({ company: 'bot' })), { status: 'success' });
});

test('duplicate normalized email+role has stable success and no repeated notification', async () => {
  const stored = new Set<string>();
  let notifications = 0;
  const handle = createRecruitmentHandler({
    checkConfiguration: () => null, verifyCaptcha: async () => true, consumeRateLimit: async () => true,
    save: async (row) => { const key = `${row.email}:${row.role}`; if (stored.has(key)) return 'duplicate'; stored.add(key); return 'submitted'; },
    notify: async () => { notifications++; }
  });
  assert.equal((await handle(form())).duplicate, false);
  assert.equal((await handle(form({ email: 'test@EXAMPLE.invalid' }))).duplicate, true);
  assert.equal((await handle(form({ role: 'cohost' }))).duplicate, false);
  assert.equal(stored.size, 2);
  assert.equal(notifications, 2);
});

test('storage failure preserves input and reports error instead of fabricated success', async () => {
  let notifications = 0;
  const handle = createRecruitmentHandler({
    checkConfiguration: () => null, verifyCaptcha: async () => true, consumeRateLimit: async () => true,
    save: async () => { throw new RegistrationStorageError('DATABASE_UNREACHABLE'); },
    notify: async () => { notifications++; }
  });
  const result = await handle(form({ availability: 'Tuesday evening' }));
  assert.equal(result.status, 'error');
  assert.equal(result.error, 'server');
  assert.equal(result.fields?.availability, 'Tuesday evening');
  assert.equal(notifications, 0);
});

test('failed optional organizer notification never turns a saved registration into failure', async () => {
  let saved: Registration | undefined;
  const handle = createRecruitmentHandler({
    checkConfiguration: () => null, verifyCaptcha: async () => true, consumeRateLimit: async () => true,
    save: async (row) => { saved = row; return 'submitted'; },
    notify: async () => { throw Error('Unavailable'); }
  });
  assert.equal((await handle(form())).status, 'success');
  assert.equal(saved?.role, 'reader');
});

test('captcha, configuration and persistent throttle failures cannot reach persistence', async () => {
  for (const expected of ['configuration', 'captcha', 'rateLimit'] as const) {
    let writes = 0;
    const handle = createRecruitmentHandler({
      checkConfiguration: () => expected === 'configuration' ? 'DATABASE_NOT_CONFIGURED' : null,
      verifyCaptcha: async () => expected !== 'captcha',
      consumeRateLimit: async () => expected !== 'rateLimit',
      save: async () => { writes++; return 'submitted'; }, notify: async () => undefined
    });
    assert.equal((await handle(form())).error, expected);
    assert.equal(writes, 0);
  }
});
