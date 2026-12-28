import 'server-only';
import { checkPersistenceHealth, weeklyPlaces } from './db';
import { getPublishedGroups, getUpcomingSessions } from './catalogue';

export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://book-club-padova.vercel.app';

export async function getRegistrationAvailability() {
  const health = await checkPersistenceHealth();
  return { open: health.status === 'ok', health };
}

/** Share the same live availability and next meeting across all public views. */
export async function getPublicGroups(id?: string) {
  const now = Date.now();
  const published = getPublishedGroups(undefined, now).filter(group => !id || group.id === id);
  return Promise.all(published.map(async group => {
    const sessions = getUpcomingSessions(group, now);
    // Keep meeting details and email contact available during storage outages.
    const remaining = await weeklyPlaces(group).catch(() => null);
    return { ...group, sessions, remaining, enrollment: remaining === 0 ? 'full' as const : group.enrollment };
  }));
}
