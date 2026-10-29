import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import {
  BarChart3,
  Users,
  LineChart,
  CheckSquare,
  Megaphone,
  LayoutGrid,
  CalendarCheck,
} from 'lucide-react';

export default async function ReportsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);

  const [
    totalContacts,
    contactsByStage,
    totalDeals,
    openDeals,
    wonDeals,
    totalTasks,
    doneTasks,
    appointmentsCount,
    formsCount,
    campaignsCount,
  ] = await Promise.all([
    prisma.contact.count({ where: { organizationId: org.id } }),
    prisma.contact.groupBy({
      by: ['stage'],
      where: { organizationId: org.id },
      _count: true,
    }),
    prisma.deal.count({ where: { organizationId: org.id } }),
    prisma.deal.count({ where: { organizationId: org.id, closedAt: null } }),
    prisma.deal.aggregate({
      where: { organizationId: org.id, stage: { isWon: true } },
      _sum: { valueCents: true },
      _count: true,
    }),
    prisma.task.count({ where: { organizationId: org.id } }),
    prisma.task.count({ where: { organizationId: org.id, status: 'DONE' } }),
    prisma.appointment.count({ where: { organizationId: org.id } }),
    prisma.form.count({ where: { organizationId: org.id } }),
    prisma.campaign.count({ where: { organizationId: org.id } }),
  ]);

  const taskCompletion = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
  const stageMap: Record<string, number> = Object.fromEntries(
    contactsByStage.map((r) => [r.stage, r._count]),
  );

  const kpis = [
    { label: 'Contacts', value: totalContacts, icon: Users, color: 'brand' },
    {
      label: 'Opportunités',
      value: totalDeals,
      sub: `${openDeals} ouverte(s)`,
      icon: LineChart,
      color: 'brand',
    },
    {
      label: 'Deals gagnés',
      value: wonDeals._count,
      sub: wonDeals._sum.valueCents ? `$${(wonDeals._sum.valueCents / 100).toFixed(0)}` : '$0',
      icon: BarChart3,
      color: 'success',
    },
    {
      label: 'Tâches',
      value: totalTasks,
      sub: `${taskCompletion}% terminées`,
      icon: CheckSquare,
      color: 'brand',
    },
    { label: 'Rendez-vous', value: appointmentsCount, icon: CalendarCheck, color: 'brand' },
    { label: 'Formulaires', value: formsCount, icon: LayoutGrid, color: 'brand' },
    { label: 'Campagnes', value: campaignsCount, icon: Megaphone, color: 'brand' },
  ];

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-ink-900">Rapports</h1>
      <p className="mt-1 text-sm text-ink-600">
        Vue d'ensemble de l'activité de votre espace {org.name}.
      </p>

      <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="card p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-ink-500">
                  {kpi.label}
                </p>
                <div
                  className={`rounded-md bg-${kpi.color === 'success' ? 'success' : 'brand'}-50 p-1.5 text-${kpi.color === 'success' ? 'success' : 'brand'}-700`}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold text-ink-900">{kpi.value}</p>
              {kpi.sub && <p className="mt-1 text-xs text-ink-500">{kpi.sub}</p>}
            </div>
          );
        })}
      </div>

      <section className="mt-10">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-500">
          Répartition des contacts par étape
        </h2>
        <div className="card mt-3 p-6">
          {totalContacts === 0 ? (
            <p className="text-sm text-ink-500">
              Aucun contact à répartir pour le moment. Ajoutez votre premier contact pour voir cette
              répartition.
            </p>
          ) : (
            <div className="space-y-3">
              {(['LEAD', 'PROSPECT', 'CUSTOMER', 'CHURNED'] as const).map((s) => {
                const count = stageMap[s] || 0;
                const pct = Math.round((count / totalContacts) * 100);
                return (
                  <div key={s}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-ink-800">{s}</span>
                      <span className="text-ink-500">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-ink-100">
                      <div
                        className="h-full bg-gradient-to-r from-brand-400 to-brand-700"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
