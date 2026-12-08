'use client';

import React, { useEffect, useMemo, useState } from 'react';
import type { InvoiceDTO } from '@/types/lot5';

export interface WavePayTerminalProps {
  locationId?: string;
  invoiceNumber?: string;
  initialInvoice?: InvoiceDTO | null;
}

type PaymentMethodTab = 'WAVE' | 'ORANGE' | 'MTN' | 'CARD';

function formatXof(amount: number): string {
  return `${new Intl.NumberFormat('fr-FR').format(Math.round(amount))} XOF`;
}

export function WavePayTerminal({
  locationId = 'loc_abj_med_01',
  invoiceNumber = 'INV-2024-00892',
  initialInvoice = null,
}: WavePayTerminalProps) {
  const [invoice, setInvoice] = useState<InvoiceDTO | null>(initialInvoice);
  const [loading, setLoading] = useState<boolean>(!initialInvoice);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [activeMethod, setActiveMethod] = useState<PaymentMethodTab>('WAVE');
  const [phoneNumber, setPhoneNumber] = useState<string>('07 48 92 11 00');
  const [pinCode, setPinCode] = useState<string>('');
  const [isSendingPush, setIsSendingPush] = useState<boolean>(false);
  const [remainingSec, setRemainingSec] = useState<number>(14 * 60 + 52);

  const notify = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  useEffect(() => {
    if (initialInvoice) return;
    let cancelled = false;

    async function loadInvoice() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(
          `/api/lot5/billing/invoices?locationId=${encodeURIComponent(locationId)}`,
          { headers: { 'x-location-id': locationId } },
        );
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json?.error?.message || 'Impossible de charger la facture.');
        }

        const list: InvoiceDTO[] = Array.isArray(json.data) ? json.data : [];
        const target = list.find((inv) => inv.invoiceNumber === invoiceNumber) || list[0] || null;

        if (!cancelled) {
          setInvoice(target);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error ? err.message : 'Erreur réseau lors du chargement de la facture.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadInvoice();
    return () => {
      cancelled = true;
    };
  }, [locationId, invoiceNumber, initialInvoice]);

  const isPaid = useMemo(() => {
    if (!invoice) return false;
    return invoice.status === 'PAID' || invoice.remainingBalanceXof <= 0;
  }, [invoice]);

  useEffect(() => {
    if (isPaid) return;
    const id = window.setInterval(() => {
      setRemainingSec((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPaid]);

  const formattedCountdown = useMemo(() => {
    const mins = Math.floor(remainingSec / 60);
    const secs = remainingSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, [remainingSec]);

  const paymentUrl = useMemo(() => {
    if (!invoice) return `https://syncrolum.com/pay/${invoiceNumber.toLowerCase()}`;
    const slug =
      invoice.paymentSlug || invoice.invoiceNumber.toLowerCase().replace(/[^a-z0-9-]/g, '');
    return `https://syncrolum.com/pay/${slug}`;
  }, [invoice, invoiceNumber]);

  const channelEnumMap: Record<PaymentMethodTab, string> = {
    WAVE: 'WAVE_MOBILE_MONEY',
    ORANGE: 'ORANGE_MONEY',
    MTN: 'MTN_MOMO',
    CARD: 'STRIPE_CARD',
  };

  const handleCopy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      notify(`${label} copié dans le presse-papiers.`);
    } catch {
      notify(`Impossible de copier ${label}.`);
    }
  };

  const handleTriggerPushPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoice || isSendingPush) return;
    setIsSendingPush(true);
    setErrorMsg(null);

    const amountToPay =
      invoice.remainingBalanceXof > 0 ? invoice.remainingBalanceXof : invoice.patientCopayXof;

    const txRef = `TX-${Date.now().toString().slice(-6)}`;

    try {
      const res = await fetch('/api/webhooks/lot5/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-location-id': locationId,
        },
        body: JSON.stringify({
          transactionRef: txRef,
          providerTxRef: `${activeMethod}-CI-${Date.now().toString().slice(-8)}`,
          invoiceNumber: invoice.invoiceNumber,
          channel: channelEnumMap[activeMethod],
          status: 'SUCCEEDED',
          amountXof: amountToPay,
          feeXof: 0,
          payerPhone: `+225 ${phoneNumber.trim()}`,
          payerEmail: invoice.debtorContact || undefined,
          latencyMs: 142,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json?.error?.message || 'Échec de confirmation du paiement.');
      }

      if (json.data?.invoice) {
        setInvoice((prev) =>
          prev
            ? {
                ...prev,
                status: json.data.invoice.status,
                paidAmountXof: json.data.invoice.paidAmountXof,
                remainingBalanceXof: json.data.invoice.remainingBalanceXof,
                receiptNumber:
                  json.data.invoice.receiptNumber || prev.invoiceNumber.replace(/^INV-/, 'REC-'),
                paidAtIso: json.data.invoice.paidAt || new Date().toISOString(),
              }
            : prev,
        );
      }
      notify(`Paiement de ${formatXof(amountToPay)} confirmé et reçu scellé.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur lors du paiement.');
    } finally {
      setIsSendingPush(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full max-w-7xl mx-auto px-4 py-8 text-text-secondary font-body-compact">
        Chargement du terminal de paiement ({invoiceNumber})...
      </div>
    );
  }

  if (errorMsg && !invoice) {
    return (
      <div className="w-full max-w-7xl mx-auto px-4 py-8">
        <div className="rounded-xl bg-error-surface border border-red-200 p-4 text-error-base font-body-compact">
          {errorMsg}
        </div>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="w-full max-w-7xl mx-auto px-4 py-8 text-text-secondary font-body-compact">
        Facture introuvable pour ce sous-compte ({locationId}).
      </div>
    );
  }

  const amountDue =
    invoice.remainingBalanceXof > 0 ? invoice.remainingBalanceXof : invoice.patientCopayXof;

  return (
    <div className="w-full max-w-7xl mx-auto px-4 md:px-6 py-6 flex flex-col gap-5">
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-6 end-6 z-50 bg-sidebar-agency text-white px-4 py-3 rounded-lg shadow-xl flex items-center gap-2.5 text-body-compact"
        >
          <span className="material-symbols-outlined text-primary-accent text-lg">
            check_circle
          </span>
          <span>{toastMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl bg-error-surface border border-red-200 p-3.5 text-error-base text-body-compact font-medium"
        >
          {errorMsg}
        </div>
      )}

      {/* Bandeau supérieur statut / webhook */}
      <section
        className={`w-full rounded-xl p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 ${
          isPaid
            ? 'bg-success-surface border border-emerald-200 text-success-text'
            : 'bg-card-bg border border-border-subtle text-on-surface'
        }`}
      >
        <div className="flex items-start sm:items-center gap-3">
          <span className="material-symbols-outlined text-xl shrink-0">
            {isPaid ? 'verified' : 'schedule'}
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-section-h2 font-semibold">
                {isPaid
                  ? 'Paiement confirmé • Reçu définitif scellé eIDAS'
                  : `Facture ${invoice.invoiceNumber} • En attente de règlement`}
              </span>
              <span className="font-code-snippet text-code-snippet px-2 py-0.5 rounded bg-surface-muted text-text-secondary">
                {locationId}
              </span>
            </div>
            <p className="font-caption text-text-secondary mt-0.5">
              Débiteur : <strong className="text-on-surface">{invoice.debtorName}</strong> • Lien :{' '}
              <button
                type="button"
                onClick={() => handleCopy(paymentUrl, 'Lien de paiement')}
                className="font-code-snippet text-primary underline"
              >
                {paymentUrl}
              </button>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {!isPaid ? (
            <span className="font-code-snippet text-code-snippet font-semibold tabular-nums px-2.5 py-1 rounded bg-surface-muted text-on-surface">
              Session : {formattedCountdown}
            </span>
          ) : (
            <span className="font-code-snippet text-code-snippet font-semibold px-2.5 py-1 rounded bg-white text-success-text">
              Reçu : {invoice.receiptNumber || invoice.invoiceNumber}
            </span>
          )}
        </div>
      </section>

      {isPaid ? (
        /* Vue Reçu Certifié eIDAS */
        <article className="w-full bg-card-bg rounded-2xl border border-border-subtle shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-border-subtle">
            <div>
              <span className="font-table-header text-text-muted uppercase tracking-wider block">
                Quittance &amp; Reçu Certifié eIDAS
              </span>
              <h1 className="font-headline-h1 text-on-surface mt-0.5">
                Reçu {invoice.receiptNumber || invoice.invoiceNumber} — {invoice.debtorName}
              </h1>
              <p className="font-caption text-text-secondary mt-0.5">
                Émetteur : {invoice.issuerName} • Devise : {invoice.currency}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 px-3.5 rounded-lg bg-surface-muted hover:bg-slate-200 text-on-surface font-form-label flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-base">print</span>
                <span>Imprimer</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    invoice.sha256Hash || '4a8f9c102b4d9981e7f3a8b27c65e011',
                    'Empreinte SHA-256',
                  )
                }
                className="h-9 px-3.5 rounded-lg bg-primary hover:bg-primary-hover text-on-primary font-form-label font-medium flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-base">verified_user</span>
                <span>Copier Hash eIDAS</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-surface-muted/60 p-4 rounded-xl">
            <div>
              <span className="font-caption text-text-muted block">Montant réglé</span>
              <span className="font-kpi-metric text-success-text tabular-nums">
                {formatXof(invoice.paidAmountXof || invoice.subtotalXof)}
              </span>
            </div>
            <div>
              <span className="font-caption text-text-muted block">Reste dû</span>
              <span className="font-kpi-metric text-on-surface tabular-nums">
                {formatXof(invoice.remainingBalanceXof)}
              </span>
            </div>
            <div>
              <span className="font-caption text-text-muted block">Empreinte SHA-256</span>
              <span className="font-code-snippet text-code-snippet text-on-surface break-all">
                {invoice.sha256Hash || '4a8f9c102b4d9981e7f3a8b27c65e011'}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border-subtle">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="bg-surface-muted text-text-muted font-table-header uppercase text-start">
                  <th className="py-2.5 px-4">Prestation</th>
                  <th className="py-2.5 px-3 text-center">Qté</th>
                  <th className="py-2.5 px-4 text-end">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle font-body-compact">
                {invoice.lineItems.map((line) => (
                  <tr key={line.id}>
                    <td className="py-3 px-4 font-medium text-on-surface">{line.description}</td>
                    <td className="py-3 px-3 text-center tabular-nums">{line.quantity}</td>
                    <td className="py-3 px-4 text-end font-code-snippet font-semibold tabular-nums">
                      {formatXof(line.totalXof)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      ) : (
        /* Vue Checkout Public : Récapitulatif + QR Code & Push Téléphone */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-card-bg rounded-xl border border-border-subtle shadow-sm p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-border-subtle">
              <div>
                <h1 className="font-headline-h1 text-on-surface">{invoice.issuerName}</h1>
                <p className="font-caption text-text-muted">
                  Facture {invoice.invoiceNumber} • Débiteur : {invoice.debtorName}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-caption font-medium bg-warning-surface text-tertiary">
                En attente
              </span>
            </div>

            <div className="divide-y divide-border-subtle/50 font-body-compact">
              {invoice.lineItems.map((line) => (
                <div key={line.id} className="py-2.5 flex items-start justify-between gap-3">
                  <div>
                    <div className="font-medium text-on-surface">{line.description}</div>
                    <div className="font-caption text-text-muted">
                      Qté : {line.quantity} • PU : {formatXof(line.unitPriceXof)}
                    </div>
                  </div>
                  <span className="font-code-snippet font-semibold text-on-surface tabular-nums">
                    {formatXof(line.totalXof)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-border-subtle space-y-1.5 font-body-compact">
              <div className="flex justify-between text-text-secondary">
                <span>Sous-total</span>
                <span className="font-code-snippet tabular-nums">
                  {formatXof(invoice.subtotalXof)}
                </span>
              </div>
              {invoice.insurerCoverageXof > 0 && (
                <div className="flex justify-between text-secondary">
                  <span>Prise en charge ({invoice.insurerCoveragePct}%)</span>
                  <span className="font-code-snippet tabular-nums">
                    - {formatXof(invoice.insurerCoverageXof)}
                  </span>
                </div>
              )}
              <div className="pt-2 flex justify-between items-baseline">
                <span className="font-section-h2 text-on-surface">Total Net à Régler</span>
                <span className="font-kpi-metric text-on-surface tabular-nums">
                  {formatXof(amountDue)}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-card-bg rounded-xl border border-border-subtle shadow-sm p-6 space-y-5">
            <div>
              <span className="font-form-label text-on-surface block mb-2">Mode de règlement</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(
                  [
                    { id: 'WAVE', label: 'Wave', sub: 'Instantané' },
                    { id: 'ORANGE', label: 'Orange MoMo', sub: 'CI & UEMOA' },
                    { id: 'MTN', label: 'MTN MoMo', sub: 'Réseau CI' },
                    { id: 'CARD', label: 'Carte CB/Visa', sub: 'Stripe' },
                  ] as const
                ).map((tab) => {
                  const selected = activeMethod === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveMethod(tab.id)}
                      className={`p-3 rounded-lg border text-center transition-all ${
                        selected
                          ? 'border-primary bg-primary-surface text-on-surface'
                          : 'border-border-subtle bg-surface-muted text-text-secondary hover:bg-slate-100'
                      }`}
                    >
                      <div className="text-caption font-semibold">{tab.label}</div>
                      <div className="text-[11px] text-text-muted">{tab.sub}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
              {/* Option 1 : QR Code */}
              <div className="p-4 rounded-xl bg-surface-muted flex flex-col items-center justify-between text-center gap-3">
                <div className="w-full flex items-center justify-between">
                  <span className="text-caption font-semibold uppercase text-on-surface">
                    Option 1 : QR Code
                  </span>
                  <span className="text-caption text-primary font-medium">En attente</span>
                </div>

                <div className="p-3 bg-white rounded-lg shadow-xs">
                  <svg
                    className="w-36 h-36 text-on-surface"
                    fill="currentColor"
                    viewBox="0 0 120 120"
                  >
                    <rect x="8" y="8" width="32" height="32" />
                    <rect x="14" y="14" width="20" height="20" fill="#ffffff" />
                    <rect x="19" y="19" width="10" height="10" />
                    <rect x="80" y="8" width="32" height="32" />
                    <rect x="86" y="14" width="20" height="20" fill="#ffffff" />
                    <rect x="91" y="19" width="10" height="10" />
                    <rect x="8" y="80" width="32" height="32" />
                    <rect x="14" y="86" width="20" height="20" fill="#ffffff" />
                    <rect x="19" y="91" width="10" height="10" />
                    <rect x="48" y="14" width="8" height="8" />
                    <rect x="62" y="24" width="10" height="8" />
                    <rect x="48" y="48" width="24" height="24" />
                    <rect x="80" y="52" width="12" height="8" />
                    <rect x="50" y="82" width="14" height="10" />
                    <rect x="82" y="84" width="24" height="12" />
                  </svg>
                </div>

                <p className="font-caption text-text-secondary">
                  Scannez avec votre application mobile pour régler{' '}
                  <strong>{formatXof(amountDue)}</strong>.
                </p>
              </div>

              {/* Option 2 : Push Téléphone */}
              <form
                onSubmit={handleTriggerPushPayment}
                className="p-4 rounded-xl bg-surface-muted flex flex-col justify-between gap-3"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-caption font-semibold uppercase text-on-surface">
                      Option 2 : Push Téléphone
                    </span>
                    <span className="text-caption text-text-muted">Réception auto</span>
                  </div>

                  <div>
                    <label
                      htmlFor="terminal-phone"
                      className="block font-form-label text-on-surface mb-1"
                    >
                      Numéro de compte ({activeMethod})
                    </label>
                    <div className="flex rounded-lg overflow-hidden border border-border-subtle bg-white">
                      <span className="px-3 py-2 bg-slate-100 font-code-snippet text-code-snippet text-on-surface flex items-center">
                        +225
                      </span>
                      <input
                        id="terminal-phone"
                        type="tel"
                        required
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        className="flex-1 px-3 py-2 font-code-snippet text-code-snippet text-on-surface focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="terminal-pin"
                      className="block font-form-label text-on-surface mb-1"
                    >
                      Code PIN / Approbateur (optionnel)
                    </label>
                    <input
                      id="terminal-pin"
                      type="password"
                      maxLength={6}
                      value={pinCode}
                      onChange={(e) => setPinCode(e.target.value)}
                      placeholder="••••"
                      className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-white font-code-snippet text-code-snippet text-on-surface focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSendingPush}
                  className="w-full h-11 px-4 rounded-lg bg-primary hover:bg-primary-hover disabled:opacity-60 text-on-primary font-form-label font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <span className="material-symbols-outlined text-lg">
                    {isSendingPush ? 'sync' : 'send_to_mobile'}
                  </span>
                  <span>
                    {isSendingPush ? 'Confirmation en cours...' : `Payer ${formatXof(amountDue)}`}
                  </span>
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
