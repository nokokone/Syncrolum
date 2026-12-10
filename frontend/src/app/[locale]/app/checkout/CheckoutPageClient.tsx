'use client';

/**
 * CheckoutPageClient — demo page for CheckoutProviderSelector (Vague 4b).
 *
 * Charter v2 ivory shell. Wires the selector to a demo-only `onConfirm`
 * handler that would normally POST /api/orders in a real fork. Fork
 * authors copy this file and replace `handleConfirm` with their own
 * order-creation flow.
 */

import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import { ArrowLeft, ShoppingBag } from 'lucide-react';
import {
  BUTTON_CLASSES,
  CARD_CLASSES,
  LABEL_CLASSES,
  PILL_CLASSES,
  SHELL_CLASSES,
} from '@/config/syncrolumDesignSystem';
import {
  CheckoutProviderSelector,
  type CheckoutProviderId,
} from '@/components/payments/CheckoutProviderSelector';

export interface CheckoutPageClientProps {
  locale: string;
  amount: number;
  currency: string;
  orderId: string | null;
}

export function CheckoutPageClient({
  locale,
  amount,
  currency,
  orderId,
}: CheckoutPageClientProps): React.JSX.Element {
  const router = useRouter();
  const [confirmed, setConfirmed] = useState<CheckoutProviderId | null>(null);

  const handleConfirm = useCallback((providerId: CheckoutProviderId) => {
    // Demo-only — a real fork would POST /api/orders here with
    // `{ provider: providerId, amount, currency, orderId? }`, then
    // redirect the user to the returned `paymentUrl`.
    setConfirmed(providerId);
  }, []);

  const handleCancel = useCallback(() => {
    router.push(`/${locale}/app/dashboard`);
  }, [router, locale]);

  const displayAmount = (() => {
    const zeroDecimal = new Set(['XOF', 'XAF', 'JPY', 'KRW', 'VND']);
    if (zeroDecimal.has(currency)) return `${amount.toLocaleString('fr-FR')} ${currency}`;
    return `${(amount / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
  })();

  return (
    <div className={SHELL_CLASSES.page}>
      <div className={SHELL_CLASSES.contentColumn}>
        <button
          type="button"
          onClick={() => router.back()}
          className={`${BUTTON_CLASSES.ghost} mb-5`}
        >
          <ArrowLeft className="h-4 w-4" />
          Retour
        </button>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
          <section className={`${CARD_CLASSES.elevated} p-6 lg:p-8`}>
            <CheckoutProviderSelector
              currency={currency}
              amount={amount}
              title="Finaliser le paiement"
              subtitle={
                orderId
                  ? `Commande ${orderId} — choisissez le moyen de paiement qui vous convient.`
                  : 'Choisissez le moyen de paiement adapté à votre région.'
              }
              onConfirm={handleConfirm}
              onCancel={handleCancel}
            />
          </section>

          <aside className={`${CARD_CLASSES.base} h-fit p-6`}>
            <div className={LABEL_CLASSES.eyebrow}>Récapitulatif</div>
            <div className="mt-3 flex items-center gap-3">
              <span
                aria-hidden
                className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#EAE5DC] text-[#0E1512]"
              >
                <ShoppingBag className="h-4 w-4" />
              </span>
              <div>
                <div className="text-[13px] font-medium text-[#0E1512]">
                  {orderId ?? 'Commande en cours'}
                </div>
                <div className="font-mono text-[11px] uppercase tracking-wider text-[#6E7A74]">
                  {currency}
                </div>
              </div>
            </div>
            <div className="mt-5 flex items-baseline justify-between border-t border-[#E3DDD2] pt-4">
              <span className="text-[13px] text-[#4A5550]">Total</span>
              <span className="font-mono text-[18px] font-bold tabular-nums text-[#0E1512]">
                {displayAmount}
              </span>
            </div>

            {confirmed && (
              <div className="mt-5 rounded-[12px] border border-[#1FD67A]/35 bg-[#1FD67A]/[0.06] p-4">
                <span className={PILL_CLASSES.signature}>Démo</span>
                <p className="mt-2 text-[12.5px] leading-snug text-[#0E1512]">
                  Provider sélectionné :{' '}
                  <span className="font-semibold uppercase">{confirmed}</span>. Dans un fork réel,
                  le parent POST ici <code>/api/orders</code> puis redirige vers le{' '}
                  <code>paymentUrl</code> retourné.
                </p>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
