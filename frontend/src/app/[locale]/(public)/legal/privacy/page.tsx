import { useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';

const LAST_UPDATED = '2026-10-29';

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <PrivacyContent />;
}

function PrivacyContent() {
  const t = useTranslations('legal.privacy');
  const sectionKeys = [
    'intro',
    'collected',
    'use',
    'sharing',
    'retention',
    'rights',
    'cookies',
    'contact',
  ] as const;

  return (
    <section className="bg-white py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold tracking-tight text-ink-900">
          {t('title')}
        </h1>
        <p className="mt-2 text-sm text-ink-500">
          {t('lastUpdated', { date: LAST_UPDATED })}
        </p>

        <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>À faire valider par un juriste.</strong>
          <p className="mt-1">{t('placeholder')}</p>
        </div>

        <div className="mt-10 space-y-8">
          {sectionKeys.map((key) => (
            <section key={key}>
              <h2 className="text-xl font-semibold text-ink-900">
                {t(`sections.${key}`)}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-700">
                — À compléter avec le texte juridique définitif. Ce contenu est
                un placeholder pour permettre la mise en ligne du site et faire
                la relecture juridique en parallèle.
              </p>
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}
