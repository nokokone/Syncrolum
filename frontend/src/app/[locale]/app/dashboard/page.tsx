import { useTranslations } from 'next-intl';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { Link } from '@/i18n/navigation';
import { Users, LineChart, CheckSquare, DollarSign, Plus, Info } from 'lucide-react';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('app.dashboard');

  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);

  // Live counts (fall back to demo data when the org has nothing yet).
  const [contactsCount, openDealsCount, pendingTasksCount] = org
    ? await Promise.all([
        prisma.contact.count({ where: { organizationId: org.id } }),
        prisma.deal.count({ where: { organizationId: org.id, closedAt: null } }),
        prisma.task.count({ where: { organizationId: org.id, status: 'TODO' } }),
      ])
    : [0, 0, 0];

  const hasData = contactsCount + openDealsCount + pendingTasksCount > 0;

  const stats = hasData
    ? [
        { labelKey: 'newContacts', value: String(contactsCount), icon: Users },
        { labelKey: 'openDeals', value: String(openDealsCount), icon: LineChart },
        { labelKey: 'pendingTasks', value: String(pendingTasksCount), icon: CheckSquare },
        { labelKey: 'revenue', value: '—', icon: DollarSign },
      ]
    : [
        { labelKey: 'newContacts', value: '142', icon: Users },
        { labelKey: 'openDeals', value: '38', icon: LineChart },
        { labelKey: 'pendingTasks', value: '12', icon: CheckSquare },
        { labelKey: 'revenue', value: '$12 480', icon: DollarSign },
      ];

  const greetingName = user?.name || user?.email?.split('@')[0] || 'there';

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
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
            <Info className="h-3 w-3" />
            {t('demoBadge')}
          </span>
        )}
      </div>

      {!hasData && (
        <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50/60 p-4 text-sm text-amber-900">
          {t('demoNote')}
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

      <QuickActions />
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
        <p className="text-xs font-medium uppercase tracking-wider text-ink-500">
          {t(labelKey)}
        </p>
        <div className="rounded-md bg-brand-50 p-1.5 text-brand-700">
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-3 text-3xl font-bold text-ink-900">{value}</p>
    </div>
  );
}

function QuickActions() {
  const t = useTranslations('app.dashboard.quickActions');
  const actions = [
    { href: '/app/contacts', labelKey: 'addContact' as const },
    { href: '/app/pipeline', labelKey: 'newDeal' as const },
    { href: '/app/tasks', labelKey: 'newTask' as const },
    { href: '/app/campaigns', labelKey: 'newCampaign' as const },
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
            <span className="text-sm font-medium text-ink-800">
              {t(a.labelKey)}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
