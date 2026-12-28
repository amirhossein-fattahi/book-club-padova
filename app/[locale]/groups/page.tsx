import AvailabilityWatcher from '@/components/AvailabilityWatcher';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { GroupsBanner } from '@/components/Illustrations';
import RegistrationForm from '@/components/RegistrationForm';
import { getRegistrationAvailability, getPublicGroups } from '@/lib/site';
import GroupSpotlight from '@/components/GroupSpotlight';
import GroupCatalogue from '@/components/GroupCatalogue';

export const dynamic = 'force-dynamic';

export default async function GroupsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Groups');
  const [{ open }, published] = await Promise.all([getRegistrationAvailability(), getPublicGroups()]);
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 pb-10 sm:px-6">
      <AvailabilityWatcher counts={Object.fromEntries(published.map(item => [item.id, item.remaining ?? null]))} />
      <header className="mx-auto max-w-2xl text-center">
        {published.length !== 1 && <GroupsBanner className="mx-auto mb-6 w-full max-w-lg" />}
        <h1 className="font-serif text-4xl font-bold text-ink">{t(published.length ? 'title' : 'empty')}</h1>
        <p className="mt-4 text-lg text-ink/70">{t(published.length ? 'subtitle' : 'detailsPending')}</p>
      </header>
      {published.length === 1 && <div className="mx-auto mt-8 max-w-3xl"><GroupSpotlight group={published[0]} /></div>}
      {published.length > 1 && <GroupCatalogue groups={published} />}
      <section id="reader-interest" className="mx-auto mt-8 max-w-3xl scroll-mt-24">
        <h2 className="text-center font-serif text-2xl font-bold text-ink">{t('formTitle')}</h2>
        {open && <p className="mx-auto mb-6 mt-3 max-w-xl text-center text-sm text-ink/70">{t('formIntro')}</p>}
        <RegistrationForm kind="reader" registrationOpen={open} />
      </section>
    </div>
  );
}
