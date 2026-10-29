import { useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import {
  Users,
  LineChart,
  Zap,
  CalendarCheck,
  LayoutGrid,
  Inbox,
  BarChart3,
  Building2,
  Check,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <HomeContent />;
}

function HomeContent() {
  const t = useTranslations('home');
  const tCta = useTranslations('cta');

  const featureIcons = {
    crm: Users,
    pipeline: LineChart,
    automation: Zap,
    calendar: CalendarCheck,
    forms: LayoutGrid,
    inbox: Inbox,
    analytics: BarChart3,
    teams: Building2,
  } as const;

  const featureKeys: (keyof typeof featureIcons)[] = [
    'crm',
    'pipeline',
    'automation',
    'calendar',
    'forms',
    'inbox',
    'analytics',
    'teams',
  ];

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="hero-gradient relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
              <Sparkles className="h-3.5 w-3.5" />
              {t('hero.badge')}
            </div>
            <h1 className="animate-fade-up mt-6 text-balance text-4xl font-bold tracking-tight text-ink-900 sm:text-5xl md:text-6xl">
              {t('hero.title')}
            </h1>
            <p className="animate-fade-up mt-6 text-balance text-lg leading-relaxed text-ink-600 sm:text-xl">
              {t('hero.subtitle')}
            </p>
            <div className="animate-fade-up mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/signup" className="btn btn-primary px-6 py-3">
                {t('hero.primaryCta')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/features" className="btn btn-secondary px-6 py-3">
                {t('hero.secondaryCta')}
              </Link>
            </div>
            <p className="animate-fade-up mt-5 text-xs text-ink-500">
              {tCta('trialNote')}
            </p>
          </div>

          {/* Mock dashboard preview */}
          <div className="animate-fade-up mt-16 overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-2xl shadow-brand-900/5">
            <div className="flex items-center gap-1.5 border-b border-ink-200 bg-ink-50 px-4 py-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-yellow-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-green-400" />
              <span className="ml-3 font-mono text-xs text-ink-500">
                app.syncrolum.com/fr/app/dashboard
              </span>
            </div>
            <div className="grid gap-3 p-6 md:grid-cols-4">
              {[
                { label: 'Nouveaux leads', value: '142', delta: '+18%' },
                { label: 'Deals ouverts', value: '38', delta: '+6%' },
                { label: 'CA (30j)', value: '$12 480', delta: '+24%' },
                { label: 'Satisfaction', value: '4.8/5', delta: '+0.3' },
              ].map((s) => (
                <div
                  key={s.label}
                  className="rounded-lg border border-ink-200 bg-white p-4"
                >
                  <p className="text-xs font-medium text-ink-500">{s.label}</p>
                  <p className="mt-2 text-2xl font-bold text-ink-900">
                    {s.value}
                  </p>
                  <p className="mt-1 text-xs font-medium text-success">
                    {s.delta}
                  </p>
                </div>
              ))}
            </div>
            <div className="grid gap-3 px-6 pb-6 md:grid-cols-3">
              {['Lead', 'Qualifié', 'Négociation'].map((stage, i) => (
                <div
                  key={stage}
                  className="rounded-lg border border-ink-200 bg-ink-50 p-3"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-sm font-semibold text-ink-800">
                      {stage}
                    </p>
                    <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-ink-500">
                      {4 + i * 2}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {Array.from({ length: 2 }).map((_, j) => (
                      <div
                        key={j}
                        className="rounded-md border border-ink-200 bg-white p-2.5 shadow-sm"
                      >
                        <p className="text-xs font-medium text-ink-900">
                          Contact #{i * 2 + j + 1}
                        </p>
                        <p className="mt-1 text-xs text-ink-500">
                          ${(i + 1) * 500 + j * 150}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="mt-10 text-center text-sm text-ink-500">
            {t('hero.trustLine')}
          </p>
        </div>
      </section>

      {/* ---------- Features grid ---------- */}
      <section id="features" className="bg-white py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">
              {t('features.title')}
            </h2>
            <p className="mt-4 text-lg text-ink-600">{t('features.subtitle')}</p>
          </div>

          <div className="mt-16 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featureKeys.map((key) => {
              const Icon = featureIcons[key];
              return (
                <div
                  key={key}
                  className="group rounded-xl border border-ink-200 bg-white p-6 transition-all hover:border-brand-300 hover:shadow-lg hover:shadow-brand-500/5"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700 transition-colors group-hover:bg-brand-600 group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-semibold text-ink-900">
                    {t(`features.items.${key}.title`)}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-600">
                    {t(`features.items.${key}.description`)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------- Before / After ---------- */}
      <section className="bg-ink-50 py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">
              {t('problems.title')}
            </h2>
            <p className="mt-4 text-lg text-ink-600">
              {t('problems.subtitle')}
            </p>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-ink-200 bg-white p-7">
              <h3 className="text-lg font-semibold text-ink-900">
                {t('problems.beforeTitle')}
              </h3>
              <ul className="mt-5 space-y-3">
                {(t.raw('problems.beforeItems') as string[]).map((item) => (
                  <li key={item} className="flex gap-3 text-sm text-ink-700">
                    <span className="mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-ink-300" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-brand-200 bg-gradient-to-br from-brand-50 to-white p-7">
              <h3 className="text-lg font-semibold text-brand-800">
                {t('problems.afterTitle')}
              </h3>
              <ul className="mt-5 space-y-3">
                {(t.raw('problems.afterItems') as string[]).map((item) => (
                  <li key={item} className="flex gap-3 text-sm text-ink-700">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Pricing teaser ---------- */}
      <section className="bg-white py-20 sm:py-28">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">
            {t('pricingTeaser.title')}
          </h2>
          <p className="mt-4 text-lg text-ink-600">
            {t('pricingTeaser.subtitle')}
          </p>
          <div className="mt-8">
            <Link href="/pricing" className="btn btn-secondary">
              {t('pricingTeaser.viewPricing')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- Final CTA ---------- */}
      <section className="relative overflow-hidden bg-gradient-to-br from-ink-900 via-brand-900 to-brand-800 py-20 sm:py-28">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(34,211,238,0.15),transparent_50%)]" />
        <div className="relative mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {t('finalCta.title')}
          </h2>
          <p className="mt-4 text-lg text-brand-100">{t('finalCta.subtitle')}</p>
          <div className="mt-9">
            <Link
              href="/signup"
              className="btn btn-primary bg-white text-ink-900 shadow-xl hover:bg-brand-50"
            >
              {t('finalCta.button')}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <p className="mt-4 text-xs text-brand-200">{tCta('trialNote')}</p>
        </div>
      </section>
    </>
  );
}
