/** Keep date formatting independent of the private draft catalogue in client bundles. */
export function formatSessionDate(startsAt: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'it' ? 'it-IT' : 'en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome'
  }).format(new Date(startsAt));
}
