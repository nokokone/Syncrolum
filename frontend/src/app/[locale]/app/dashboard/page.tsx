import { useTranslations } from 'next-intl';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { Link } from '@/i18n/navigation';
import { Users, LineChart, CheckSquare, DollarSign, Plus, Info } from 'lucide-react';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('app.dashboard');

  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);

  const since30d = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [contactsCount, openDealsCount, pendingTasksCount, closedDealsSum] = await Promise.all([
    prisma.contact.count({
      where: { organizationId: org.id, createdAt: { gte: since30d } },
    }),
    prisma.deal.count({ where: { organizationId: org.id, closedAt: null } }),
    prisma.task.count({ where: { organizationId: org.id, status: 'TODO' } }),
    prisma.deal.aggregate({
      where: {
        organizationId: org.id,
        closedAt: { gte: since30d },
        stage: { isWon: true },
      },
      _sum: { valueCents: true },
    }),
  ]);

  const revenue = closedDealsSum._sum.valueCents ?? 0;
  const hasData = contactsCount + openDealsCount + pendingTasksCount + revenue > 0;

  const stats = hasData
    ? [
        { labelKey: 'newContacts', value: String(contactsCount), icon: Users },
        { labelKey: 'openDeals', value: String(openDealsCount), icon: LineChart },
        { labelKey: 'pendingTasks', value: String(pendingTasksCount), icon: CheckSquare },
        {
          labelKey: 'revenue',
          value: `$${(revenue / 100).toLocaleString('fr-FR')}`,
          icon: DollarSign,
        },
      ]
    : [
        { labelKey: 'newContacts', value: '0', icon: Users },
        { labelKey: 'openDeals', value: '0', icon: LineChart },
        { labelKey: 'pendingTasks', value: '0', icon: CheckSquare },
        { labelKey: 'revenue', value: '$0', icon: DollarSign },
      ];

  const greetingName = user.name || user.email?.split('@')[0] || 'there';

  return (
    <div className="p-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">
            {t('welcome', { name: greetingName })}
          </h1>
          <p className="mt-1 text-sm text-ink-600">{t('welcomeSub')}</p>
        </div>
        {!hasData && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-800">
            <Info className="h-3 w-3" />
            Votre espace est tout neuf
          </span>
        )}
      </div>

      {!hasData && (
        <div className="mt-5 rounded-lg border border-brand-200 bg-brand-50/60 p-4 text-sm text-brand-900">
          Ajoutez votre premier contact, créez une opportunité ou planifiez une tâche — tous vos
          chiffres s'actualiseront en temps réel.
        </div>
      )}

      <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <StatCard
              key={stat.labelKey}
              labelKey={stat.labelKey as 'newContacts' | 'openDeals' | 'pendingTasks' | 'revenue'}
              value={stat.value}
              icon={Icon}
            />
          );
        })}
      </div>

      <QuickActions locale={locale} />
    </div>
  );
}

function StatCard({
  labelKey,
  value,
  icon: Icon,
}: {
  labelKey: 'newContacts' | 'openDeals' | 'pendingTasks' | 'revenue';
  value: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  const t = useTranslations('app.dashboard.stats');
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wider text-ink-500">{t(labelKey)}</p>
        <div className="rounded-md bg-brand-50 p-1.5 text-brand-700">
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-3 text-3xl font-bold text-ink-900">{value}</p>
    </div>
  );
}

function QuickActions({ locale }: { locale: string }) {
  const t = useTranslations('app.dashboard.quickActions');
  const actions = [
    { href: `/${locale}/app/contacts`, labelKey: 'addContact' as const },
    { href: `/${locale}/app/pipeline`, labelKey: 'newDeal' as const },
    { href: `/${locale}/app/tasks`, labelKey: 'newTask' as const },
    { href: `/${locale}/app/campaigns`, labelKey: 'newCampaign' as const },
  ];
  return (
    <section className="mt-10">
      <h2 className="text-sm font-semibold text-ink-800">{t('title')}</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {actions.map((a) => (
          <Link
            key={a.href}
            href={a.href}
            className="card flex items-center gap-3 p-4 transition-all hover:border-brand-300 hover:shadow"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-brand-50 text-brand-700">
              <Plus className="h-4 w-4" />
            </div>
            <span className="text-sm font-medium text-ink-800">{t(a.labelKey)}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
