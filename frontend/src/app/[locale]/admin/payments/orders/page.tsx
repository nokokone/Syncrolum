import { setRequestLocale } from 'next-intl/server';
import { OrdersOpsView } from '@/components/admin/OrdersOpsView';

/**
 * /:locale/admin/payments/orders — SUPERADMIN orders operations panel.
 *
 * Auth check lives on /api/admin/orders (requireAdmin) and
 * /api/admin/orders/[id]/cancel (requireSuperadmin). Non-admins see an
 * empty table + forbidden pill; admins see the list but cancel attempts
 * 403 at the endpoint and surface via the modal.
 */
export default async function AdminOrdersOpsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <OrdersOpsView locale={locale} />;
}
