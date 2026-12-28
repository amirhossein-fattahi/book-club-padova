import AvailabilityWatcher from '@/components/AvailabilityWatcher';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { getPublicGroups } from '@/lib/site';
import GroupSpotlight from '@/components/GroupSpotlight';
import { Link } from '@/i18n/navigation';
import { HeroReadingScene, StepChooseBook, StepJoinGroup, StepMeetCafe } from '@/components/Illustrations';

export const dynamic = 'force-dynamic';

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Home');
  const published = await getPublicGroups();
  const [featured] = published;
  const single = published.length === 1;
  const steps = [
    { icon: <StepChooseBook />, title: t('how.step1.title'), desc: t('how.step1.desc') },
    { icon: <StepJoinGroup />, title: t('how.step2.title'), desc: t('how.step2.desc') },
    { icon: <StepMeetCafe />, title: t('how.step3.title'), desc: t('how.step3.desc') }
  ];
  return (
    <div>
      <AvailabilityWatcher counts={Object.fromEntries(published.map(item => [item.id, item.remaining ?? null]))} />
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-7 px-4 py-8 sm:px-6 lg:grid-cols-2 lg:py-16">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-clay-200 bg-white/70 px-3 py-1 text-xs font-semibold text-clay-700">
              <span className="h-1.5 w-1.5 rounded-full bg-forest-500" />{t('hero.badge')}
            </span>
            <h1 className="mt-5 font-serif text-4xl font-bold leading-tight text-ink sm:text-5xl">{t('hero.title')}</h1>
            <p className="mt-5 max-w-xl text-lg text-ink/70">{t(featured ? 'hero.subtitle' : 'hero.pending')}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href={single ? `/groups/${featured.id}` : '/groups'} className="inline-flex items-center justify-center rounded-full bg-clay-600 px-6 py-3 text-center font-semibold text-white transition-colors hover:bg-clay-700">{single ? t('hero.bookCta', { book: featured.title }) : t(featured ? 'hero.exploreCta' : 'hero.waitlist')}</Link>
              <Link href="/facilitator" className="inline-flex items-center justify-center rounded-full border border-clay-300 bg-white px-6 py-3 text-center font-semibold text-clay-800 transition-colors hover:bg-clay-50">{t('hero.facilitatorCta')}</Link>
            </div>
            <ul className="mt-8 hidden flex-wrap gap-x-5 lg:flex gap-y-2 border-t border-clay-200/70 pt-5 text-xs font-medium text-ink/60">
              {[t('hero.bookLabel'), t('hero.sessionLabel'), t('hero.languageLabel')].map(label => <li key={label} className="flex items-center gap-2"><span aria-hidden="true" className="h-1 w-1 rounded-full bg-clay-500" />{label}</li>)}
            </ul>
          </div>
          {featured ? <GroupSpotlight group={featured} /> : <div className="relative hidden lg:block">
            <HeroReadingScene className="mx-auto w-full max-w-md" />
            <p className="mt-2 text-center text-sm italic text-ink/50">{t('hero.caption')}</p>
          </div>}
        </div>
      </section>
      <section className="border-y border-clay-100 bg-white/50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-serif text-3xl font-bold text-ink">{t('how.title')}</h2>
            <p className="mt-3 text-ink/70">{t('how.subtitle')}</p>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {steps.map((step, i) => <div key={step.title} className="rounded-2xl border border-clay-100 bg-white p-6 shadow-card">
              <div className="flex items-center gap-3">{step.icon}<span className="flex h-8 w-8 items-center justify-center rounded-full bg-clay-100 font-serif text-clay-700">{i + 1}</span></div>
              <h3 className="mt-4 font-serif text-xl font-bold text-ink">{step.title}</h3><p className="mt-2 text-sm text-ink/70">{step.desc}</p>
            </div>)}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-3xl px-4 pt-12 sm:px-6">
        <h2 className="mb-5 font-serif text-3xl font-bold">{t('faq.title')}</h2>
        {['host', 'first', 'language', 'signup', 'dates'].map(topic => (
          <details key={topic} className="border-b border-clay-200">
            <summary className="cursor-pointer py-4 font-semibold text-clay-800">{t(`faq.${topic}.question`)}</summary>
            <p className="pb-5 leading-relaxed text-ink/80">{t(`faq.${topic}.answer`)}</p>
          </details>
        ))}
      </section>
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="rounded-3xl bg-forest-700 px-6 py-10 text-white sm:px-12">
          <h2 className="font-serif text-3xl font-bold">{t('cta.title')}</h2>
          <p className="mt-4 max-w-2xl text-white/85">{t('cta.subtitle')}</p>
          <Link href="/facilitator" className="mt-7 inline-flex rounded-full bg-white px-6 py-3 font-semibold text-forest-700 hover:bg-clay-50">{t('cta.button')}</Link>
        </div>
      </section>
    </div>
  );
}
