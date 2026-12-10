import { setRequestLocale } from 'next-intl/server';
import { WebhookFeedView } from '@/components/admin/WebhookFeedView';

/**
 * /:locale/admin/payments/webhooks — SUPERADMIN webhook monitoring feed.
 *
 * Admin auth gate runs at the API level via `requireAdmin('ADMIN')` on
 * `/api/admin/payments/webhooks`. A non-admin visiting this page gets
 * a loading skeleton that resolves into an empty table + a "forbidden"
 * pill — same model as /admin/dashboard and the other admin pages.
 */
export default async function AdminWebhooksPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <WebhookFeedView locale={locale} />;
}
