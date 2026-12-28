/** Keep date formatting independent of the private draft catalogue in client bundles. */
export function formatSessionDate(startsAt: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'it' ? 'it-IT' : 'en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome'
  }).format(new Date(startsAt));
}

const week = 7 * 24 * 60 * 60 * 1000;
const rome = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Rome', timeZoneName: 'longOffset'
});

function romeOffset(ms: number) {
  const zone = rome.formatToParts(ms).find(part => part.type === 'timeZoneName')!.value;
  const [hours, minutes] = zone.slice(4).split(':').map(Number);
  return (hours * 60 + minutes) * 60_000;
}

/** Advance by calendar weeks in Padova, preserving the local hour across daylight saving. */
export function nextWeeklyDate(first: string, now: number): string {
  const start = Date.parse(first);
  if (start > now) return first;
  const localStart = start + romeOffset(start);
  const elapsed = now + romeOffset(now) - localStart;
  const next = localStart + (Math.floor(elapsed / week) + 1) * week;
  return new Date(next - romeOffset(next)).toISOString();
}

export function formatWeeklyTime(startsAt: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'it' ? 'it-IT' : 'en-GB', {
    weekday: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome'
  }).format(new Date(startsAt));
}
