'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import type { BookGroup } from '@/data/groups';
import { formatSessionDate } from '@/lib/session-date';
import BookCover from './BookCover';

export default function GroupCatalogue({ groups }: { groups: BookGroup[] }) {
  const t = useTranslations('Groups');
  const locale = useLocale();
  const [search, setSearch] = useState('');
  const [language, setLanguage] = useState('all');
  const [genre, setGenre] = useState('all');
  const query = search.trim().toLocaleLowerCase(locale);
  const visible = groups.filter(group => (!query || [group.title, group.author, group.facilitator].some(text => text.toLocaleLowerCase(locale).includes(query))) &&
    (language === 'all' || group.meetingLanguage === language || group.meetingLanguage === 'either') &&
    (genre === 'all' || group.genre === genre));
  const control = 'mt-2 w-full rounded-xl border border-clay-200 bg-white px-4 py-3 text-ink focus:border-clay-500';

  if (groups.length === 0) return (
    <div className="mx-auto mt-10 max-w-2xl rounded-2xl border border-clay-200 bg-white p-8 text-center sm:p-10">
      <span aria-hidden="true" className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-clay-100 text-clay-700"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-6 w-6"><path d="M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1V5Z" strokeLinejoin="round" /><path d="M12 6v14" /></svg></span>
      <h2 className="mt-5 font-serif text-2xl font-bold text-ink">{t('empty')}</h2>
      <p className="mt-3 leading-relaxed text-ink/70">{t('detailsPending')}</p>
      <a href="#reader-interest" className="mt-6 inline-flex rounded-full bg-clay-600 px-6 py-3 text-sm font-semibold text-white hover:bg-clay-700">{t('formTitle')}</a>
    </div>
  );

  return (
    <section className="mt-10" aria-label={t('title')}>
      <div className="grid gap-4 rounded-2xl border border-clay-100 bg-white/70 p-5 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
        <label className="text-sm font-medium text-ink sm:col-span-2 lg:col-span-1">{t('search')}
          <input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder={t('searchPlaceholder')} className={control} />
        </label>
        <label className="text-sm font-medium text-ink">{t('languageFilter')}
          <select value={language} onChange={event => setLanguage(event.target.value)} className={control}>
            <option value="all">{t('allLanguages')}</option>
            {(['it', 'en', 'either'] as const).map(value => <option key={value} value={value}>{t(`languages.${value}`)}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium text-ink">{t('genreFilter')}
          <select value={genre} onChange={event => setGenre(event.target.value)} className={control}>
            <option value="all">{t('allGenres')}</option>
            {(['classic', 'literary', 'mystery', 'scifi', 'nonfiction', 'poetry'] as const).map(value => <option key={value} value={value}>{t(`genres.${value}`)}</option>)}
          </select>
        </label>
      </div>
      <p role="status" aria-live="polite" className="my-6 text-sm text-ink/60">{t('results', { count: visible.length })}</p>
      {visible.length ? <div className="grid gap-6 md:grid-cols-2">
        {visible.map(group => <article key={group.id} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-clay-100 bg-white shadow-card">
          <div className="grid grid-cols-[84px_minmax(0,1fr)] items-start gap-5 p-5 sm:grid-cols-[108px_minmax(0,1fr)] sm:p-6">
            <BookCover title={group.title} author={group.author} cover={group.cover} />
            <div className="min-w-0">
              <span className="text-xs font-semibold uppercase tracking-wider text-clay-700">{t(`genres.${group.genre}`)}</span>
              <h2 className="mt-2 break-words font-serif text-2xl font-bold leading-tight text-ink"><Link href={`/groups/${group.id}`} className="hover:text-clay-700">{group.title}</Link></h2>
              <p className="mt-2 text-sm text-ink/70">{group.author}</p>
              <p className="mt-3 text-xs text-ink/60">{t('narratedBy', { name: group.facilitator })}</p>
            </div>
          </div>
          <div className="flex flex-1 flex-col border-t border-clay-100 px-5 py-5 sm:px-6">
            <div className="flex flex-wrap gap-2 text-xs font-medium">
              <span className="rounded-full bg-clay-50 px-3 py-1 text-clay-800">{t(`languages.${group.meetingLanguage}`)}</span>
              <span className={`rounded-full px-3 py-1 ${group.enrollment === 'open' ? 'bg-forest-500/10 text-forest-700' : 'bg-clay-100 text-clay-800'}`}>{t(group.enrollment)}</span>
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-ink/50">{t('nextSession')}</p>
            <time dateTime={group.sessions[0].startsAt} className="mt-1 text-sm font-medium text-ink">{formatSessionDate(group.sessions[0].startsAt, locale)}</time>
            <p className="mt-2 text-sm text-ink/70">{group.location} · {t('minutes', { count: group.sessions[0].durationMinutes })}</p>
            <p className="mt-2 text-sm text-ink/60">{group.cost}</p>
            <Link href={`/groups/${group.id}`} className="mt-6 inline-flex items-center justify-center rounded-full border border-clay-300 px-5 py-2.5 text-sm font-semibold text-clay-800 transition-colors hover:bg-clay-50">{t('viewGroup')} <span className="ml-2" aria-hidden="true">→</span></Link>
          </div>
        </article>)}
      </div> : <div className="rounded-2xl border border-clay-100 bg-white p-10 text-center">
        <p className="font-medium text-ink">{t('noResults')}</p>
        <button type="button" onClick={() => { setSearch(''); setLanguage('all'); setGenre('all'); }} className="mt-4 font-semibold text-clay-700 underline underline-offset-4">{t('resetFilters')}</button>
      </div>}
      <p className="mt-5 text-xs text-ink/50">{t('timezone')}</p>
    </section>
  );
}
