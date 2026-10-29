import { useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Check, ArrowRight } from 'lucide-react';

export default async function FeaturesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <FeaturesContent />;
}

function FeaturesContent() {
  const t = useTranslations('features');
  const tCta = useTranslations('cta');

  const sectionKeys = ['sales', 'marketing', 'ops', 'data'] as const;

  return (
    <>
      <section className="hero-gradient py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h1 className="text-4xl font-bold tracking-tight text-ink-900 sm:text-5xl">
            {t('title')}
          </h1>
          <p className="mt-5 text-lg text-ink-600">{t('subtitle')}</p>
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="mx-auto max-w-6xl space-y-20 px-4 sm:px-6 lg:px-8">
          {sectionKeys.map((key, idx) => {
            const items = t.raw(`sections.${key}.items`) as Array<{
              title: string;
              description: string;
            }>;
            return (
              <div
                key={key}
                className={`grid gap-10 md:grid-cols-2 md:items-center ${
                  idx % 2 === 1 ? 'md:[&>div:first-child]:order-last' : ''
                }`}
              >
                <div>
                  <h2 className="text-2xl font-bold text-ink-900 sm:text-3xl">
                    {t(`sections.${key}.title`)}
                  </h2>
                  <ul className="mt-6 space-y-4">
                    {items.map((item) => (
                      <li key={item.title} className="flex gap-3">
                        <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                          <Check className="h-3 w-3" />
                        </div>
                        <div>
                          <p className="font-semibold text-ink-900">
                            {item.title}
                          </p>
                          <p className="mt-1 text-sm text-ink-600">
                            {item.description}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl border border-ink-200 bg-gradient-to-br from-ink-50 to-brand-50/30 p-6 shadow-sm">
                  <div className="aspect-video rounded-lg border border-ink-200 bg-white shadow-sm" />
                  <p className="mt-3 text-xs text-ink-500">
                    Aperçu — capture d'écran de l'interface (à remplacer).
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-ink-50 py-20">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight text-ink-900">
            {tCta('startTrial')}
          </h2>
          <p className="mt-3 text-ink-600">{tCta('trialNote')}</p>
          <div className="mt-8">
            <Link href="/signup" className="btn btn-primary">
              {tCta('startTrial')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
