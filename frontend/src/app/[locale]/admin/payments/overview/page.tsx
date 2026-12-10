import { setRequestLocale } from 'next-intl/server';
import { PaymentsOverviewView } from '@/components/admin/PaymentsOverviewView';

/**
 * /:locale/admin/payments/overview — SUPERADMIN payments dashboard.
 *
 * Single-snapshot view (orders success rate, webhooks ingest, outbox
 * backlog, provider config). Auth check at API level.
 */
export default async function AdminPaymentsOverviewPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <PaymentsOverviewView locale={locale} />;
}
