import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import { TrendingUp, Users, LineChart, DollarSign } from 'lucide-react';

export default async function SuccessStatsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);

  const [contacts, deals, closedDeals, wonSum] = await Promise.all([
    prisma.contact.count({ where: { organizationId: org.id } }),
    prisma.deal.count({ where: { organizationId: org.id } }),
    prisma.deal.count({
      where: { organizationId: org.id, closedAt: { not: null } },
    }),
    prisma.deal.aggregate({
      where: { organizationId: org.id, stage: { isWon: true } },
      _sum: { valueCents: true },
    }),
  ]);

  const conversionRate = contacts > 0 ? Math.round((closedDeals / contacts) * 100) : 0;

  return (
    <div className="p-8">
      <div className="flex items-start gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg">
          <TrendingUp className="h-7 w-7" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Votre succès avec Syncrolum</h1>
          <p className="mt-1 text-sm text-ink-600">
            Mesurez l'impact de Syncrolum sur votre activité, depuis votre inscription.
          </p>
        </div>
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Users}
          label="Contacts gérés"
          value={contacts.toLocaleString('fr-FR')}
          color="from-brand-500 to-brand-700"
        />
        <StatCard
          icon={LineChart}
          label="Opportunités créées"
          value={deals.toLocaleString('fr-FR')}
          color="from-indigo-500 to-blue-600"
        />
        <StatCard
          icon={TrendingUp}
          label="Taux de conversion"
          value={`${conversionRate}%`}
          color="from-emerald-500 to-teal-600"
        />
        <StatCard
          icon={DollarSign}
          label="CA réalisé"
          value={`$${((wonSum._sum.valueCents ?? 0) / 100).toLocaleString('fr-FR')}`}
          color="from-amber-500 to-orange-600"
        />
      </div>

      <div className="mt-10 rounded-2xl border border-brand-200 bg-gradient-to-br from-brand-50 to-white p-7">
        <h2 className="text-lg font-bold text-ink-900">🎉 Félicitations pour votre parcours !</h2>
        <p className="mt-2 text-sm text-ink-700">
          Chaque action que vous menez dans Syncrolum contribue à construire une machine commerciale
          plus efficace. Continuez — chaque contact, chaque campagne et chaque deal gagné renforce
          votre entreprise.
        </p>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="card p-5">
      <div
        className={`inline-flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br ${color} text-white shadow`}
      >
        <Icon className="h-5 w-5" />
      </div>
      <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-ink-500">{label}</p>
      <p className="mt-1 text-3xl font-bold text-ink-900">{value}</p>
    </div>
  );
}
