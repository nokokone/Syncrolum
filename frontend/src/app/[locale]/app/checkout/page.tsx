import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/syncrolum/current-user';
import { CheckoutPageClient } from './CheckoutPageClient';

/**
 * /:locale/app/checkout — Checkout provider selector demo (Vague 4b).
 *
 * Shell SSR : auth gate + locale. The actual selector is the client
 * component below. The parent app wires its own order flow — this page
 * is intentionally a demo surface that any fork can copy or restyle.
 *
 * Query params:
 *   - `amount` (optional, default 2500) — smallest currency unit
 *   - `currency` (optional, default "XOF")
 *   - `orderId` (optional) — for the parent POST /api/orders call later
 */
export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const q = await searchParams;
  const amountRaw = Array.isArray(q.amount) ? q.amount[0] : q.amount;
  const currencyRaw = Array.isArray(q.currency) ? q.currency[0] : q.currency;
  const orderIdRaw = Array.isArray(q.orderId) ? q.orderId[0] : q.orderId;
  const parsedAmount = Number(amountRaw ?? '');
  const amount =
    Number.isFinite(parsedAmount) && parsedAmount > 0 ? Math.floor(parsedAmount) : 2500;
  const currency =
    typeof currencyRaw === 'string' && /^[A-Za-z]{3,4}$/.test(currencyRaw)
      ? currencyRaw.toUpperCase()
      : 'XOF';
  const orderId = typeof orderIdRaw === 'string' ? orderIdRaw : null;

  return (
    <CheckoutPageClient locale={locale} amount={amount} currency={currency} orderId={orderId} />
  );
}
