import { setRequestLocale } from 'next-intl/server';
import { OutboxOpsView } from '@/components/admin/OutboxOpsView';

/**
 * /:locale/admin/payments/outbox — SUPERADMIN outbox operations panel.
 *
 * Read: GET /api/admin/outbox (requireAdmin, paginated).
 * Mutate: POST /api/admin/outbox/[id]/requeue (requireSuperadmin, DEAD only).
 * Both auth gates live at the API level.
 */
export default async function AdminOutboxOpsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <OutboxOpsView locale={locale} />;
}
