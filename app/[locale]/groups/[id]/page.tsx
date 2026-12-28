import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { getPublishedGroups } from '@/lib/catalogue';
import { formatSessionDate, formatWeeklyTime } from '@/lib/session-date';
import { getPublicGroups, getRegistrationAvailability } from '@/lib/site';
import BookCover from '@/components/BookCover';
import RegistrationForm from '@/components/RegistrationForm';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ locale: string; id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id, locale } = await params;
  const group = getPublishedGroups().find(item => item.id === id);
  if (!group) return {};
  return { title: `${group.title} · Circolo del Libro`, description: locale === 'it' && group.descriptionIt || group.description };
}

export default async function GroupPage({ params }: Params) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const [[group], { open, contact }] = await Promise.all([getPublicGroups(id), getRegistrationAvailability()]);
  if (!group) notFound();
  const { sessions } = group;
  const t = await getTranslations('Groups');
  return <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
    <Link href="/groups" className="text-sm font-semibold text-clay-700 hover:underline">← {t('backToGroups')}</Link>
    <header className="mt-8 grid items-start gap-8 sm:grid-cols-[160px_minmax(0,1fr)] lg:grid-cols-[200px_minmax(0,1fr)]">
      <BookCover title={group.title} author={group.author} cover={group.cover} className="max-w-[160px] sm:max-w-none" />
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-clay-700">{t(`genres.${group.genre}`)}</p>
        <h1 className="mt-3 break-words font-serif text-4xl font-bold leading-tight text-ink sm:text-5xl">{group.title}</h1>
        <p className="mt-3 text-xl text-ink/70">{group.author}</p>
        <p className="mt-4 text-sm text-ink/70">{t('narratedBy', { name: group.facilitator })}</p>
        <div className="mt-5 flex flex-wrap gap-2 text-xs font-medium">
          <span className="rounded-full bg-clay-100 px-3 py-1.5 text-clay-800">{t(`languages.${group.meetingLanguage}`)}</span>
          <span className="rounded-full bg-forest-500/10 px-3 py-1.5 text-forest-700">{t(group.enrollment)}</span>
          <span className="rounded-full bg-white px-3 py-1.5 text-ink/70">{t('groupSize', { count: group.totalSeats })}</span>
        </div>
        {group.enrollment === 'open' && <a href="#join" className="mt-6 inline-flex rounded-full bg-clay-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-clay-700">{t('joinTitle')} <span className="ml-2" aria-hidden="true">↓</span></a>}
      </div>
    </header>
    <section className="mt-10 rounded-2xl border border-clay-100 bg-white p-6 sm:p-8">
      <h2 className="font-serif text-2xl font-bold text-ink">{t('aboutBook')}</h2>
      <p className="mt-4 whitespace-pre-line leading-relaxed text-ink/75">{locale === 'it' && group.descriptionIt || group.description}</p>
      <dl className="mt-6 grid gap-5 border-t border-clay-100 pt-6 sm:grid-cols-2">
        <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink/50">{t('venue')}</dt><dd className="mt-2 font-medium">{group.location}<span className="mt-1 block text-sm font-normal text-ink/70">{group.address}</span></dd></div>
        {group.weekly && <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-ink/60">{t('weeklySchedule')}</dt>
          <dd className="mt-2 font-medium">{t('weekly', { time: formatWeeklyTime(sessions[0].startsAt, locale) })}
            <span className="mt-1 block text-sm font-normal text-ink/70">{t('minutes', { count: sessions[0].durationMinutes })}</span>
          </dd>
        </div>}
      </dl>
    </section>
    <section className="mt-10">
      <h2 className="font-serif text-2xl font-bold text-ink">{t(group.weekly ? 'nextSession' : 'sessions')}</h2>
      <p className="mt-2 text-xs text-ink/60">{t('timezone')}</p>
      <ol className="mt-5 space-y-4">{sessions.map(session => <li key={session.id} className="rounded-2xl border border-clay-100 bg-white p-5 sm:p-6">
        <time dateTime={session.startsAt} className="font-semibold text-ink">{formatSessionDate(session.startsAt, locale)}</time>
        {!group.weekly && <p className="mt-2 text-sm text-clay-700">{t('minutes', { count: session.durationMinutes })}</p>}
      </li>)}</ol>
    </section>
    <section id="join" className="mt-12 scroll-mt-24">
      <h2 className="font-serif text-2xl font-bold text-ink">{t(group.enrollment === 'open' ? 'joinTitle' : group.enrollment)}</h2>
      {group.enrollment === 'open' ? <>
        {open && <p className="mb-6 mt-3 text-sm text-ink/70">{t(group.weekly ? 'weeklyJoin' : 'joinIntro')}</p>}
        <RegistrationForm kind="reader" group={group} registrationOpen={open} contactEmail={contact} />
      </> : <div className="mt-4 rounded-2xl border border-clay-100 bg-white p-6 text-ink/70">
        <p>{t('closedBody')}</p>
        <Link href="/groups#reader-interest" className="mt-4 inline-block font-semibold text-clay-700 underline">{t('formTitle')}</Link>
      </div>}
    </section>
  </div>;
}
