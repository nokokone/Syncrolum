'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Check, Sparkles } from 'lucide-react';

/**
 * Pricing table.
 *
 * Prices are centralized here so you can change them in a single place.
 * To tweak later: edit the `PLANS` array below. Annual billing applies
 * a 2-month free discount (10 months paid for 12).
 */
const PLANS = [
  { id: 'starter', monthly: 19, annual: 190, highlighted: false },
  { id: 'growth', monthly: 49, annual: 490, highlighted: true },
  { id: 'agency', monthly: 149, annual: 1490, highlighted: false },
  { id: 'enterprise', monthly: null, annual: null, highlighted: false },
] as const;

export function PricingClient() {
  const t = useTranslations('pricing');
  const tCta = useTranslations('cta');
  const [period, setPeriod] = useState<'monthly' | 'yearly'>('monthly');

  return (
    <>
      <section className="hero-gradient py-20">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h1 className="text-4xl font-bold tracking-tight text-ink-900 sm:text-5xl">
            {t('title')}
          </h1>
          <p className="mt-5 text-lg text-ink-600">{t('subtitle')}</p>

          <div className="mt-8 inline-flex items-center gap-1 rounded-full border border-ink-200 bg-white p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setPeriod('monthly')}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                period === 'monthly'
                  ? 'bg-ink-900 text-white'
                  : 'text-ink-600 hover:text-ink-900'
              }`}
            >
              {t('toggle.monthly')}
            </button>
            <button
              type="button"
              onClick={() => setPeriod('yearly')}
              className={`relative rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                period === 'yearly'
                  ? 'bg-ink-900 text-white'
                  : 'text-ink-600 hover:text-ink-900'
              }`}
            >
              {t('toggle.yearly')}
              <span className="ml-1 inline-flex items-center rounded-full bg-success/10 px-1.5 py-0.5 text-[10px] font-semibold text-success">
                {t('toggle.saveBadge')}
              </span>
            </button>
          </div>
        </div>
      </section>

      <section className="bg-white pb-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {PLANS.map((plan) => {
              const features = t.raw(`plans.${plan.id}.features`) as string[];
              const price =
                period === 'monthly' ? plan.monthly : plan.annual ? Math.round(plan.annual / 12) : null;

              return (
                <div
                  key={plan.id}
                  className={`relative flex flex-col rounded-2xl border p-6 ${
                    plan.highlighted
                      ? 'border-brand-500 bg-gradient-to-br from-brand-50 to-white shadow-xl shadow-brand-500/10'
                      : 'border-ink-200 bg-white'
                  }`}
                >
                  {plan.highlighted && (
                    <div className="absolute -top-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white shadow">
                      <Sparkles className="h-3 w-3" />
                      {t('mostPopular')}
                    </div>
                  )}
                  <h3 className="text-lg font-bold text-ink-900">
                    {t(`plans.${plan.id}.name`)}
                  </h3>
                  <p className="mt-1 min-h-[2.5rem] text-sm text-ink-600">
                    {t(`plans.${plan.id}.tagline`)}
                  </p>

                  <div className="mt-5">
                    {price !== null ? (
                      <>
                        <span className="text-4xl font-bold text-ink-900">
                          ${price}
                        </span>
                        <span className="ml-1 text-sm text-ink-500">
                          {period === 'monthly'
                            ? t('perMonth')
                            : t('perMonthYearlyBilled')}
                        </span>
                      </>
                    ) : (
                      <span className="text-2xl font-bold text-ink-900">
                        {t('contactSales')}
                      </span>
                    )}
                  </div>

                  <ul className="mt-6 flex-1 space-y-2.5">
                    {features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-ink-700">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                        {f}
                      </li>
                    ))}
                  </ul>

                  <Link
                    href={plan.id === 'enterprise' ? '/contact' : '/signup'}
                    className={`btn mt-7 w-full ${
                      plan.highlighted ? 'btn-primary' : 'btn-secondary'
                    }`}
                  >
                    {plan.id === 'enterprise' ? t('contactSales') : t('trial')}
                  </Link>
                </div>
              );
            })}
          </div>

          <div className="mt-14 rounded-2xl border border-amber-200 bg-amber-50 p-6">
            <h3 className="text-sm font-semibold text-amber-900">
              {t('notes.title')}
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-amber-900">
              {(t.raw('notes.items') as string[]).map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="mt-1 inline-block h-1 w-1 shrink-0 rounded-full bg-amber-700" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <p className="mt-10 text-center text-sm text-ink-500">
            {tCta('trialNote')}
          </p>
        </div>
      </section>
    </>
  );
}
