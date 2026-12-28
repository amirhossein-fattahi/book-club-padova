import { getLocale, getTranslations } from 'next-intl/server';
import type { BookGroup } from '@/data/groups';
import { Link } from '@/i18n/navigation';
import { formatSessionDate, formatWeeklyTime } from '@/lib/session-date';
import GroupStatus from '@/components/GroupStatus';
import BookCover from './BookCover';

export default async function GroupSpotlight({ group }: { group: BookGroup }) {
  const locale = await getLocale();
  const t = await getTranslations('Groups');
  const meeting = group.sessions[0];
  return (
    <article className="min-w-0 overflow-hidden rounded-3xl border border-clay-200 bg-white shadow-card">
      <div className="grid grid-cols-[88px_minmax(0,1fr)] items-center gap-5 bg-clay-50 p-5 sm:grid-cols-[124px_minmax(0,1fr)] sm:gap-7 sm:p-7">
        <BookCover title={group.title} author={group.author} cover={group.cover} coverImage={group.coverImage} className="-rotate-3" />
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-forest-700"><GroupStatus group={group} /></p>
          <h2 className="mt-2 break-words font-serif text-3xl font-bold sm:text-4xl">{group.title}</h2>
          <p className="mt-1 text-ink/70">{group.author}</p>
          <p className="mt-3 text-sm text-clay-800">{t('narratedBy', { name: group.facilitator })}</p>
        </div>
      </div>
      <div className="space-y-4 p-5 sm:p-7">
        <div>
          <p className="text-sm font-semibold text-clay-700">{t('nextSession')}</p>
          <time className="mt-1 block font-semibold" dateTime={meeting.startsAt}>{formatSessionDate(meeting.startsAt, locale)}</time>
          <p className="mt-1 text-sm text-ink/70">
            {group.weekly && <>{t('weekly', { time: formatWeeklyTime(meeting.startsAt, locale) })} · </>}
            {t('minutes', { count: meeting.durationMinutes })}
          </p>
        </div>
        <div>
          <p className="font-semibold">{group.location}</p>
          <p className="text-sm text-ink/70">{group.address}</p>
        </div>
        <p className="text-sm font-medium text-forest-700">{t(`languages.${group.meetingLanguage}`)}{!group.weekly && ' · ' + t('groupSize', { count: group.totalSeats })}</p>
        <Link href={`/groups/${group.id}`} className="block rounded-full bg-forest-700 px-5 py-3 text-center font-semibold text-white hover:bg-forest-600">
          {t(group.enrollment === 'open' ? 'joinTitle' : 'viewGroup')} <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}
