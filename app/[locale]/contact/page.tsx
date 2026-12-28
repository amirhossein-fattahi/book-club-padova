import { getTranslations, setRequestLocale } from 'next-intl/server';
import EmailLink from '@/components/EmailLink';
import { StepMeetCafe } from '@/components/Illustrations';
import { Link } from '@/i18n/navigation';
import { getRegistrationAvailability } from '@/lib/site';
import ContactForm from '@/components/ContactForm';
import { alertsEnabled } from '@/lib/notify';

export const dynamic = 'force-dynamic';
export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Contact');
  const { open, contact } = await getRegistrationAvailability();
  return <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
    <div className="mb-4"><StepMeetCafe /></div>
    <h1 className="font-serif text-4xl font-bold">{t('title')}</h1>
    <p className="mt-4 text-lg text-ink/70">{t('intro')}</p>
    {open && alertsEnabled() && <ContactForm />}
    <div className="mt-8 rounded-2xl border border-clay-100 bg-white p-6 shadow-card">
      <p className="font-semibold">{t('name')}</p>
      {contact && <EmailLink address={contact} />}
      <p className="mt-4 text-sm text-ink/70">{t('reply')}</p>
    </div>
    <section className="mt-8"><h2 className="font-serif text-2xl font-bold">{t('statusTitle')}</h2><p className="mt-3 text-ink/70">{t('statusBody')}</p></section>
    <Link href="/privacy" className="mt-8 inline-block text-sm text-clay-700 underline underline-offset-4">{t('privacy')}</Link>
  </div>;
}
