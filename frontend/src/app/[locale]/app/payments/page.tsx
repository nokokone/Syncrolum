import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { prisma } from '@/lib/server/prisma';
import { PaymentsClient, type SerializedOrder } from '@/components/payments/PaymentsClient';

export default async function PaymentsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);

  // Récupération des membres de l'organisation pour rétrocompatibilité
  const members = await prisma.organizationMember.findMany({
    where: { organizationId: org.id },
    select: { userId: true },
  });
  const memberIds = members.map((m) => m.userId);

  // Cloisonnement strict multi-tenant : inclut les commandes liées à l'organisation
  // ou créées par un des membres de l'organisation.
  let rawOrders: Array<{
    id: string;
    amount: number;
    currency: string;
    customerName: string | null;
    customerEmail: string | null;
    customerPhone: string | null;
    paymentMethod: string | null;
    paymentUrl: string | null;
    status: string;
    createdAt: Date;
  }> = [];

  try {
    rawOrders = await prisma.order.findMany({
      where: {
        OR: [{ organizationId: org.id }, { userId: { in: memberIds } }],
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  } catch (err) {
    console.error('[SSR payments] Échec du chargement des commandes en base:', err);
  }

  const serializedOrders: SerializedOrder[] = rawOrders.map((o) => ({
    id: o.id,
    amount: o.amount,
    currency: o.currency,
    customerName: o.customerName,
    customerEmail: o.customerEmail,
    customerPhone: o.customerPhone,
    paymentMethod: o.paymentMethod,
    paymentUrl: o.paymentUrl,
    status: o.status,
    createdAt: o.createdAt.toISOString(),
  }));

  return <PaymentsClient orders={serializedOrders} />;
}
