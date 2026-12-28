import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { StepChooseBook } from '@/components/Illustrations';

export default function NotFound() {
  const t = useTranslations('Missing');
  return (
    <section className="mx-auto max-w-xl px-5 py-10 text-center">
      <div className="flex items-center justify-center gap-3 font-serif text-4xl text-clay-700">
        <StepChooseBook /> 404
      </div>
      <h1 className="mt-6 font-serif text-3xl font-bold">{t('title')}</h1>
      <p className="mt-4 text-ink/70">{t('body')}</p>
      <Link href="/" className="mt-7 inline-block rounded-full bg-clay-600 px-6 py-3 font-semibold text-white hover:bg-clay-700">{t('home')}</Link>
    </section>
  );
}
