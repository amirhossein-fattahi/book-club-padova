import { getTranslations, setRequestLocale } from 'next-intl/server';
import { groups } from '@/data/groups';
import { GroupsBanner } from '@/components/Illustrations';
import RegistrationForm from '@/components/RegistrationForm';
import { getRegistrationAvailability } from '@/lib/site';
import { getPublishedGroups, getUpcomingSessions } from '@/lib/catalogue';
import GroupCatalogue from '@/components/GroupCatalogue';

export const dynamic = 'force-dynamic';

export default async function GroupsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Groups');
  const { open, contact } = await getRegistrationAvailability();
  const now = Date.now();
  const published = getPublishedGroups(groups, now).map(group => ({ ...group, sessions: getUpcomingSessions(group, now) }));
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 pb-10 sm:px-6">
      <header className="mx-auto max-w-2xl text-center">
        <GroupsBanner className="mx-auto mb-6 w-full max-w-lg" />
        <h1 className="font-serif text-4xl font-bold text-ink">{t(published.length ? 'title' : 'empty')}</h1>
        <p className="mt-4 text-lg text-ink/70">{t(published.length ? 'subtitle' : 'detailsPending')}</p>
      </header>
      {published.length > 0 && <GroupCatalogue groups={published} />}
      <section id="reader-interest" className="mx-auto mt-8 max-w-3xl scroll-mt-24">
        <h2 className="text-center font-serif text-2xl font-bold text-ink">{t('formTitle')}</h2>
        {open && <p className="mx-auto mb-6 mt-3 max-w-xl text-center text-sm text-ink/70">{t('formIntro')}</p>}
        <RegistrationForm kind="reader" registrationOpen={open} contactEmail={contact} />
      </section>
    </div>
  );
}
