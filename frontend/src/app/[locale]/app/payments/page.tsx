import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import { Link } from '@/i18n/navigation';
import { Plus, Receipt } from 'lucide-react';

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-700',
  PAID: 'bg-success/10 text-success',
  EXPIRED: 'bg-ink-100 text-ink-500',
  FAILED: 'bg-danger/10 text-danger',
  REFUNDED: 'bg-brand-50 text-brand-700',
};

export default async function PaymentsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);

  // Orders in the izikit model are per-user. Scope to org members instead.
  const members = await prisma.organizationMember.findMany({
    where: { organizationId: org.id },
    select: { userId: true },
  });
  const memberIds = members.map((m) => m.userId);

  const orders = await prisma.order.findMany({
    where: { userId: { in: memberIds } },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  const totalPaid = orders.filter((o) => o.status === 'PAID').reduce((s, o) => s + o.amount, 0);
  const totalPending = orders
    .filter((o) => o.status === 'PENDING')
    .reduce((s, o) => s + o.amount, 0);

  return (
    <div className="p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Paiements</h1>
          <p className="mt-1 text-sm text-ink-600">Suivez vos encaissements et factures.</p>
        </div>
        <Link href="/app/sites" className="btn btn-primary">
          <Plus className="h-4 w-4" />
          Créer un tunnel de vente
        </Link>
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">Encaissé</p>
          <p className="mt-2 text-3xl font-bold text-ink-900">
            {(totalPaid / 100).toLocaleString('fr-FR')} XOF
          </p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">En attente</p>
          <p className="mt-2 text-3xl font-bold text-ink-900">
            {(totalPending / 100).toLocaleString('fr-FR')} XOF
          </p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
            Transactions
          </p>
          <p className="mt-2 text-3xl font-bold text-ink-900">{orders.length}</p>
        </div>
      </div>

      <div className="mt-7 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <strong>Config requise :</strong> pour accepter les paiements en ligne, configurez Stripe
        (cartes internationales) ou Bictorys (Mobile Money) dans{' '}
        <code>Paramètres → Intégrations</code>. Voir <code>docs/PAIEMENTS.md</code>.
      </div>

      <h2 className="mt-10 text-sm font-semibold uppercase tracking-wider text-ink-500">
        Transactions récentes
      </h2>
      {orders.length === 0 ? (
        <div className="card mt-3 flex flex-col items-center justify-center p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <Receipt className="h-6 w-6" />
          </div>
          <h2 className="mt-5 text-lg font-semibold text-ink-900">Aucune transaction</h2>
          <p className="mt-2 max-w-sm text-sm text-ink-600">
            Vos encaissements apparaîtront ici dès les premiers paiements traités.
          </p>
        </div>
      ) : (
        <div className="card mt-3 overflow-hidden">
          <table className="w-full">
            <thead className="border-b border-ink-200 bg-ink-50 text-xs font-semibold uppercase tracking-wider text-ink-500">
              <tr>
                <th className="px-5 py-3 text-left">Client</th>
                <th className="px-5 py-3 text-left">Montant</th>
                <th className="px-5 py-3 text-left">Méthode</th>
                <th className="px-5 py-3 text-left">Statut</th>
                <th className="px-5 py-3 text-left">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100 text-sm">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-ink-50/60">
                  <td className="px-5 py-3 font-medium text-ink-900">
                    {o.customerName || o.customerEmail || '—'}
                  </td>
                  <td className="px-5 py-3 text-ink-900">
                    {(o.amount / 100).toLocaleString('fr-FR')} {o.currency}
                  </td>
                  <td className="px-5 py-3 text-ink-500">{o.paymentMethod || '—'}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[o.status] || STATUS_COLORS.PENDING}`}
                    >
                      {o.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-ink-500">
                    {o.createdAt.toISOString().slice(0, 10)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
