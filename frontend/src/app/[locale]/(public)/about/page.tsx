import { useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { ArrowRight } from 'lucide-react';

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <AboutContent />;
}

function AboutContent() {
  const t = useTranslations('about');
  const tCta = useTranslations('cta');

  const values = t.raw('values.items') as Array<{
    title: string;
    description: string;
  }>;

  return (
    <>
      <section className="hero-gradient py-20">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h1 className="text-4xl font-bold tracking-tight text-ink-900 sm:text-5xl">
            {t('title')}
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-ink-600">{t('intro')}</p>
        </div>
      </section>

      <section className="bg-white py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-2xl font-bold text-ink-900 sm:text-3xl">
            {t('values.title')}
          </h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((v) => (
              <div
                key={v.title}
                className="rounded-xl border border-ink-200 bg-white p-6"
              >
                <h3 className="font-semibold text-ink-900">{v.title}</h3>
                <p className="mt-2 text-sm text-ink-600">{v.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-ink-50 py-20">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-ink-900 sm:text-3xl">
            {tCta('startTrial')}
          </h2>
          <p className="mt-3 text-ink-600">{tCta('trialNote')}</p>
          <Link href="/signup" className="btn btn-primary mt-6">
            {tCta('startTrial')}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
