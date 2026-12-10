import { setRequestLocale } from 'next-intl/server';
import { BreakerStateView } from '@/components/admin/BreakerStateView';

/**
 * /:locale/admin/payments/breaker — SUPERADMIN circuit breaker panel.
 *
 * Read: GET /api/admin/payments/breaker (requireAdmin, read-only).
 * Mutate: POST /api/admin/payments/breaker/[provider]/reset
 * (requireSuperadmin + CSRF + logAdminAction).
 */
export default async function AdminBreakerPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <BreakerStateView locale={locale} />;
}
