import 'server-only';
import { checkPersistenceHealth, weeklyGroupFull } from './db';
import { getPublishedGroups, getUpcomingSessions } from './catalogue';

export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://book-club-padova.vercel.app';

export function getContactEmail(): string | null {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || 'amirhossein.fattahi98@gmail.com';
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

export async function getRegistrationAvailability() {
  const contact = getContactEmail();
  const health = await checkPersistenceHealth();
  return { open: health.status === 'ok' && Boolean(contact), contact, health };
}

/** Share the same live availability and next meeting across all public views. */
export async function getPublicGroups(id?: string) {
  const now = Date.now();
  const published = getPublishedGroups(undefined, now).filter(group => !id || group.id === id);
  return Promise.all(published.map(async group => {
    const sessions = getUpcomingSessions(group, now);
    // Keep meeting details and email contact available during storage outages.
    const full = await weeklyGroupFull(group).catch(() => false);
    return { ...group, sessions, enrollment: full ? 'full' as const : group.enrollment };
  }));
}
