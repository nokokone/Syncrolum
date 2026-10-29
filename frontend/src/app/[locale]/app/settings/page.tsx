import { setRequestLocale, getTranslations } from 'next-intl/server';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { LocaleSwitcher } from '@/components/ui/LocaleSwitcher';

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('app.settings');

  const user = await getCurrentUser();
  const org = user ? await getCurrentOrg(user.id) : null;

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-ink-900">{t('title')}</h1>

      <div className="mt-7 grid gap-6 lg:grid-cols-3">
        <aside className="lg:col-span-1">
          <nav className="card p-4 text-sm">
            <ul className="space-y-1">
              {(
                [
                  'profile',
                  'organization',
                  'team',
                  'billing',
                  'integrations',
                  'security',
                  'language',
                ] as const
              ).map((s) => (
                <li key={s}>
                  <a
                    href={`#${s}`}
                    className="block rounded-md px-3 py-2 text-ink-700 hover:bg-ink-50 hover:text-ink-900"
                  >
                    {t(`sections.${s}`)}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <div className="space-y-6 lg:col-span-2">
          <section id="profile" className="card p-6">
            <h2 className="text-lg font-semibold text-ink-900">
              {t('sections.profile')}
            </h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex gap-4">
                <dt className="w-32 text-ink-500">Email</dt>
                <dd className="text-ink-900">{user?.email ?? '—'}</dd>
              </div>
              <div className="flex gap-4">
                <dt className="w-32 text-ink-500">Nom</dt>
                <dd className="text-ink-900">{user?.name ?? '—'}</dd>
              </div>
            </dl>
          </section>

          <section id="organization" className="card p-6">
            <h2 className="text-lg font-semibold text-ink-900">
              {t('sections.organization')}
            </h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex gap-4">
                <dt className="w-32 text-ink-500">Nom</dt>
                <dd className="text-ink-900">{org?.name ?? '—'}</dd>
              </div>
              <div className="flex gap-4">
                <dt className="w-32 text-ink-500">Plan</dt>
                <dd>
                  <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
                    {org?.plan ?? 'STARTER'}
                  </span>
                </dd>
              </div>
              <div className="flex gap-4">
                <dt className="w-32 text-ink-500">Facturation</dt>
                <dd className="text-ink-900">
                  {org?.billingStatus ?? 'TRIALING'}
                </dd>
              </div>
            </dl>
          </section>

          <section id="language" className="card p-6">
            <h2 className="text-lg font-semibold text-ink-900">
              {t('language.title')}
            </h2>
            <p className="mt-1 text-sm text-ink-600">{t('language.subtitle')}</p>
            <div className="mt-4">
              <LocaleSwitcher />
            </div>
          </section>

          <section id="billing" className="card p-6">
            <h2 className="text-lg font-semibold text-ink-900">
              {t('sections.billing')}
            </h2>
            <p className="mt-2 text-sm text-ink-600">
              La facturation sera gérée par le prestataire de paiement
              configuré (Stripe recommandé). Voir <code>docs/PAIEMENTS.md</code>
              pour l'activation.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
