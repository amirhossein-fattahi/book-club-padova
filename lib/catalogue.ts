import { groups, type BookGroup, type GroupSession } from '../data/groups';
import { nextWeeklyDate } from './session-date';
export { formatSessionDate } from './session-date';

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const GENRES = ['classic', 'literary', 'mystery', 'scifi', 'nonfiction', 'poetry'];

function validId(id: string): boolean {
  return typeof id === 'string' && id.length <= 80 && ID.test(id);
}

/** Require an explicit offset so dates have the same meaning on Vercel and in Padova. */
export function isSessionDate(value: string): boolean {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?(?:Z|[+-](?:0\d|1[0-4]):[0-5]\d)$/.test(value)) return false;
  const calendarDate = new Date(`${value.slice(0, 10)}T00:00:00Z`);
  return Number.isFinite(Date.parse(value)) && Number.isFinite(calendarDate.getTime()) && calendarDate.toISOString().slice(0, 10) === value.slice(0, 10);
}

export function getUpcomingSessions(group: BookGroup, now = Date.now()): GroupSession[] {
  const counts = new Map<string, number>();
  for (const session of group.sessions) counts.set(session.id, (counts.get(session.id) ?? 0) + 1);
  return group.sessions.filter(session => validId(session.id) && counts.get(session.id) === 1 &&
    isSessionDate(session.startsAt) && (group.weekly || Date.parse(session.startsAt) > now) &&
    Number.isInteger(session.durationMinutes) && session.durationMinutes >= 15 && session.durationMinutes <= 240
  ).map(session => group.weekly ? { ...session, startsAt: nextWeeklyDate(session.startsAt, now) } : session)
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
}

function isComplete(group: BookGroup): boolean {
  return group.confirmed === true && validId(group.id) &&
    (!group.weekly || group.sessions.length === 1) &&
    [group.title, group.author, group.facilitator, group.description, group.location, group.address].every(value => typeof value === 'string' && Boolean(value.trim())) &&
    group.title.length <= 200 && group.author.length <= 160 &&
    GENRES.includes(group.genre) && ['en', 'it', 'either'].includes(group.meetingLanguage) &&
    ['open', 'full', 'closed'].includes(group.enrollment) &&
    Number.isInteger(group.totalSeats) && group.totalSeats > 0 && group.totalSeats <= 100;
}

/** Hide incomplete drafts, ambiguous IDs and finished groups from public listings. */
export function getPublishedGroups(catalogue: BookGroup[] = groups, now = Date.now()): BookGroup[] {
  const counts = new Map<string, number>();
  for (const group of catalogue) counts.set(group.id, (counts.get(group.id) ?? 0) + 1);
  return catalogue.filter(group => counts.get(group.id) === 1 && isComplete(group) && getUpcomingSessions(group, now).length > 0)
    .sort((a, b) => Date.parse(getUpcomingSessions(a, now)[0].startsAt) - Date.parse(getUpcomingSessions(b, now)[0].startsAt));
}

export function findJoinableSession(groupId: string, sessionId: string, now = Date.now(), catalogue: BookGroup[] = groups): { group: BookGroup; session: GroupSession } | undefined {
  const group = getPublishedGroups(catalogue, now).find(item => item.id === groupId && item.enrollment === 'open');
  const session = group && getUpcomingSessions(group, now).find(item => item.id === sessionId);
  return group && session ? { group, session } : undefined;
}
