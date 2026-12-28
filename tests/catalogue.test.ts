import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findJoinableSession, formatSessionDate, getPublishedGroups, getUpcomingSessions, isSessionDate } from '../lib/catalogue';
import type { BookGroup } from '../data/groups';
import { groups } from '../data/groups';

const now = Date.parse('2030-01-01T00:00:00Z');
const fixture: BookGroup = {
  id: 'test-circle', title: 'Test book', author: 'Test author', genre: 'literary', facilitator: 'Test narrator',
  description: 'A catalogue test fixture, never published.', location: 'Test venue', address: 'Test address',
  meetingLanguage: 'en', totalSeats: 8, confirmed: true, enrollment: 'open', cover: ['#284636', '#73472f'],
  sessions: [{ id: 'session-one', startsAt: '2030-01-10T18:30:00+01:00', durationMinutes: 90 }]
};

test('only complete confirmed future groups appear, in session order', () => {
  const earlier = { ...fixture, id: 'earlier', sessions: [{ ...fixture.sessions[0], startsAt: '2030-01-09T18:30:00+01:00' }] };
  assert.deepEqual(getPublishedGroups([
    fixture, { ...fixture, id: 'draft', confirmed: false }, { ...fixture, id: 'incomplete', address: '' },
    { ...fixture, id: 'past', sessions: [{ ...fixture.sessions[0], startsAt: '2029-01-01T18:30:00+01:00' }] }, earlier
  ], now).map(group => group.id), ['earlier', 'test-circle']);
});

test('unavailable groups, unknown sessions and ambiguous identifiers cannot be joined', () => {
  assert.equal(findJoinableSession(fixture.id, 'session-one', now, [fixture])?.group.title, 'Test book');
  assert.equal(findJoinableSession(fixture.id, 'forged', now, [fixture]), undefined);
  assert.equal(findJoinableSession(fixture.id, 'session-one', now, [{ ...fixture, enrollment: 'full' }]), undefined);
  assert.equal(findJoinableSession(fixture.id, 'session-one', now, [{ ...fixture, enrollment: 'closed' }]), undefined);
  assert.equal(findJoinableSession(fixture.id, 'session-one', now, [fixture, fixture]), undefined);
  assert.equal(findJoinableSession(fixture.id, 'session-one', now, [{ ...fixture, title: 'x'.repeat(201) }]), undefined);
  assert.equal(findJoinableSession(fixture.id, 'session-one', now, [{ ...fixture, author: 'x'.repeat(161) }]), undefined);
  assert.deepEqual(getUpcomingSessions({ ...fixture, sessions: [fixture.sessions[0], fixture.sessions[0]] }, now), []);
});

test('dates require an explicit timezone, a real calendar day and valid time', () => {
  for (const date of ['2030-01-10T18:30', '2030-02-30T18:30+01:00', '2030-01-10T25:00+01:00', 'nonsense']) assert.equal(isSessionDate(date), false, date);
  assert.equal(isSessionDate('2030-01-10T18:30:00+01:00'), true);
  assert.match(formatSessionDate('2030-07-10T18:30:00+02:00', 'en'), /18:30/);
  assert.match(formatSessionDate('2030-01-10T18:30:00+01:00', 'it'), /18:30/);
});

test('one weekly signup stays at 15:30 in Padova across clock changes', () => {
  const group = groups.find(g => g.id === 'outlive')!;
  assert.equal(group.totalSeats, 7);
  assert.equal(group.weekly, true);
  assert.equal(group.sessions.length, 1);
  for (const [at, expected] of [
    ['2026-12-28T00:00Z', '2027-01-16T14:30Z'],
    ['2027-01-16T14:30Z', '2027-01-23T14:30Z'],
    ['2027-03-27T15:00Z', '2027-04-03T13:30Z'],
    ['2027-04-03T13:29Z', '2027-04-03T13:30Z'],
    ['2027-10-30T16:00Z', '2027-11-06T14:30Z'],
    ['2027-11-06T14:29Z', '2027-11-06T14:30Z']
  ]) {
    const [session] = getUpcomingSessions(group, Date.parse(at));
    assert.equal(Date.parse(session.startsAt), Date.parse(expected));
    assert.equal(session.id, group.sessions[0].id);
    assert.match(formatSessionDate(session.startsAt, 'it'), /15:30/);
    assert.ok(findJoinableSession(group.id, session.id, Date.parse(at)));
  }
  assert.deepEqual(getPublishedGroups([{ ...group, sessions: [...group.sessions, { ...group.sessions[0], id: 'another' }] }]), []);
});
