'use client';

/**
 * PaymentsOverviewView — SUPERADMIN payments dashboard (charter v2 ivoire).
 *
 * Single endpoint: GET /api/admin/payments/overview returns a full snapshot
 * (24h + 7d windows, outbox counts, provider config). The view is
 * fetch-and-render — no streaming, no chart lib dependency. KPI tiles use
 * BENTO-grid layout; the breakdowns are compact tables with signature
 * progress bars.
 *
 * Charter v2 strict : ivoire shell, signature green #1FD67A pour les
 * positive deltas, 0E1512 ink, 10px eyebrow mono-uppercase, 20px strategic
 * panel pour les 2 colonnes résumé windows. Zéro spinner rond, zéro
 * Sparkles.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Hourglass,
  RefreshCw,
  Shield,
  Webhook,
  XCircle,
} from 'lucide-react';
import {
  BUTTON_CLASSES,
  CARD_CLASSES,
  LABEL_CLASSES,
  PILL_CLASSES,
  SHELL_CLASSES,
} from '@/config/syncrolumDesignSystem';
import { SkeletonBlock } from '@/components/ui/IvorySkeletons';
import { PaymentsSubNav } from '@/components/admin/PaymentsSubNav';
import { api, ApiError } from '@/lib/api';
import type { OverviewResponse } from '@/app/api/admin/payments/overview/route';

type ProviderId = 'stripe' | 'paypal' | 'saspay' | 'bictorys';

interface PaymentsOverviewViewProps {
  locale: string;
}

const PROVIDER_LABEL: Record<ProviderId, string> = {
  stripe: 'Stripe',
  paypal: 'PayPal',
  saspay: 'Saspay',
  bictorys: 'Bictorys',
};

function formatAgoSec(sec: number): string {
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} min`;
  const hr = Math.floor(min / 60);
  return `${hr} h`;
}

function KpiTile({
  title,
  value,
  sub,
  tone,
  icon: Icon,
}: {
  title: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  tone?: 'default' | 'signature' | 'danger' | 'warning';
  icon?: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}): React.JSX.Element {
  const valueColor =
    tone === 'signature'
      ? 'text-[#0B5D35]'
      : tone === 'danger'
        ? 'text-[#DC2626]'
        : tone === 'warning'
          ? 'text-[#B45309]'
          : 'text-[#0E1512]';
  return (
    <div className={`${CARD_CLASSES.elevated} p-5`}>
      <div className="flex items-start justify-between gap-3">
        <div className={LABEL_CLASSES.eyebrow}>{title}</div>
        {Icon && <Icon className="h-4 w-4 text-[#9AA6A0]" aria-hidden />}
      </div>
      <div
        className={`mt-2 font-mono tabular-nums text-[28px] font-bold leading-none ${valueColor}`}
      >
        {value}
      </div>
      {sub && <div className="mt-2 text-[11.5px] text-[#6E7A74]">{sub}</div>}
    </div>
  );
}

function ProviderBar({
  provider,
  count,
  total,
}: {
  provider: ProviderId;
  count: number;
  total: number;
}): React.JSX.Element {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[11.5px]">
        <span className="font-mono tracking-wider uppercase text-[#4A5550]">
          {PROVIDER_LABEL[provider]}
        </span>
        <span className="font-mono tabular-nums text-[#0E1512]">
          {count.toLocaleString('fr-FR')}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F4F1EA]">
        <div
          className="h-full rounded-full bg-[#1FD67A] transition-all"
          style={{ width: `${Math.max(pct, count > 0 ? 2 : 0)}%` }}
        />
      </div>
    </div>
  );
}

export function PaymentsOverviewView({
  locale: _locale,
}: PaymentsOverviewViewProps): React.JSX.Element {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  const load = useCallback(async (): Promise<void> => {
    try {
      setLoading(true);
      setError(null);
      setForbidden(false);
      const res = await api<OverviewResponse>('/api/admin/payments/overview');
      setData(res);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setForbidden(true);
        setData(null);
        return;
      }
      const msg = err instanceof Error ? err.message : 'Erreur de chargement';
      setError(msg);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const generatedAgo = useMemo((): string | null => {
    if (!data) return null;
    const sec = Math.floor((Date.now() - new Date(data.generatedAt).getTime()) / 1000);
    return formatAgoSec(sec);
  }, [data]);

  return (
    <div className={SHELL_CLASSES.page}>
      <div className={SHELL_CLASSES.contentColumn}>
        <PaymentsSubNav current="overview" />
        <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-[26px] font-bold tracking-tight text-[#0E1512]">
              Vue d&apos;ensemble
            </h1>
            <p className="mt-1 max-w-[62ch] text-[13px] text-[#4A5550]">
              Snapshot KPIs paiements — taux de succès, webhooks ingérés, backlog outbox,
              configuration providers. Recharge à la demande (non temps-réel, pas de polling).
              {generatedAgo && (
                <span className="font-mono text-[11.5px] text-[#9AA6A0]">
                  {' '}
                  · il y a {generatedAgo}
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className={BUTTON_CLASSES.primary}
          >
            <RefreshCw className="h-4 w-4" aria-hidden />
            {loading ? 'Chargement…' : 'Rafraîchir'}
          </button>
        </header>

        {forbidden ? (
          <div className="flex items-center gap-3 rounded-[12px] border border-[#FCA5A5] bg-[#FEF2F2] p-4">
            <Shield className="h-4 w-4 text-[#DC2626]" aria-hidden />
            <div>
              <div className="text-[13px] font-semibold text-[#DC2626]">Accès refusé</div>
              <p className="text-[12.5px] text-[#4A5550]">
                Cette vue est réservée aux rôles ADMIN et SUPERADMIN.
              </p>
            </div>
          </div>
        ) : error ? (
          <div className="flex items-center gap-3 rounded-[12px] border border-[#FCA5A5] bg-[#FEF2F2] p-4">
            <span className={PILL_CLASSES.danger}>Erreur</span>
            <p className="text-[12.5px] text-[#4A5550]">{error}</p>
          </div>
        ) : !data ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonBlock key={i} className="h-28 w-full rounded-[20px]" />
            ))}
          </div>
        ) : (
          <>
            {/* Row 1 : KPI tiles 24h */}
            <section className="mb-6">
              <div className="mb-3 flex items-center gap-2">
                <div className={LABEL_CLASSES.eyebrow}>Dernières 24 h</div>
                <span className={PILL_CLASSES.neutral}>24h</span>
              </div>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                <KpiTile
                  title="Taux de succès"
                  value={
                    data.windows['24h'].orders.successRatePercent === null
                      ? '—'
                      : `${data.windows['24h'].orders.successRatePercent}%`
                  }
                  sub={`${data.windows['24h'].orders.byStatus.PAID + data.windows['24h'].orders.byStatus.REFUNDED} payées / ${data.windows['24h'].orders.total} totales`}
                  tone={
                    data.windows['24h'].orders.successRatePercent === null
                      ? 'default'
                      : data.windows['24h'].orders.successRatePercent >= 90
                        ? 'signature'
                        : data.windows['24h'].orders.successRatePercent >= 70
                          ? 'warning'
                          : 'danger'
                  }
                  icon={CheckCircle2}
                />
                <KpiTile
                  title="Commandes pending"
                  value={data.windows['24h'].orders.byStatus.PENDING.toLocaleString('fr-FR')}
                  sub="en attente de paiement"
                  tone={data.windows['24h'].orders.byStatus.PENDING > 50 ? 'warning' : 'default'}
                  icon={Hourglass}
                />
                <KpiTile
                  title="Webhooks reçus"
                  value={data.windows['24h'].webhooks.total.toLocaleString('fr-FR')}
                  sub={`${data.windows['24h'].webhooks.pending} en cours · ${data.windows['24h'].webhooks.processed} traités`}
                  icon={Webhook}
                />
                <KpiTile
                  title="Outbox backlog"
                  value={(data.outbox.PENDING + data.outbox.FAILED).toLocaleString('fr-FR')}
                  sub={`${data.outbox.PENDING} pending · ${data.outbox.FAILED} failed · ${data.outbox.DEAD} dead`}
                  tone={
                    data.outbox.DEAD > 0 ? 'danger' : data.outbox.FAILED > 5 ? 'warning' : 'default'
                  }
                  icon={Activity}
                />
              </div>
            </section>

            {/* Row 2 : 2 col — Orders breakdown 7d + Webhooks by provider 7d */}
            <section className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className={`${CARD_CLASSES.elevated} p-5`}>
                <div className="mb-4 flex items-start justify-between">
                  <div>
                    <div className={LABEL_CLASSES.eyebrow}>Commandes · 7 jours</div>
                    <h2 className="mt-1 text-[15px] font-semibold text-[#0E1512]">
                      Répartition par statut
                    </h2>
                  </div>
                  <CreditCard className="h-4 w-4 text-[#9AA6A0]" aria-hidden />
                </div>
                <div className="mb-4 flex items-end gap-6">
                  <div>
                    <div className={LABEL_CLASSES.eyebrow}>Total</div>
                    <div className="mt-1 font-mono tabular-nums text-[22px] font-bold text-[#0E1512]">
                      {data.windows['7d'].orders.total.toLocaleString('fr-FR')}
                    </div>
                  </div>
                  <div>
                    <div className={LABEL_CLASSES.eyebrow}>Succès</div>
                    <div className="mt-1 font-mono tabular-nums text-[22px] font-bold text-[#0B5D35]">
                      {data.windows['7d'].orders.successRatePercent === null
                        ? '—'
                        : `${data.windows['7d'].orders.successRatePercent}%`}
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  {(
                    [
                      ['PAID', 'Payées', 'signature'],
                      ['PENDING', 'En attente', 'warning'],
                      ['CANCELLED', 'Annulées', 'danger'],
                      ['EXPIRED', 'Expirées', 'danger'],
                      ['FAILED', 'Échouées', 'danger'],
                      ['REFUNDED', 'Remboursées', 'neutral'],
                    ] as const
                  ).map(([key, label, tone]) => {
                    const count = data.windows['7d'].orders.byStatus[key];
                    const pct =
                      data.windows['7d'].orders.total > 0
                        ? (count / data.windows['7d'].orders.total) * 100
                        : 0;
                    const barColor =
                      tone === 'signature'
                        ? 'bg-[#1FD67A]'
                        : tone === 'warning'
                          ? 'bg-[#F59E0B]'
                          : tone === 'danger'
                            ? 'bg-[#DC2626]'
                            : 'bg-[#9AA6A0]';
                    return (
                      <div key={key}>
                        <div className="mb-1 flex items-center justify-between text-[11.5px]">
                          <span className="font-mono tracking-wider uppercase text-[#4A5550]">
                            {label}
                          </span>
                          <span className="font-mono tabular-nums text-[#0E1512]">
                            {count.toLocaleString('fr-FR')}
                            <span className="ml-1 text-[#9AA6A0]">({pct.toFixed(0)}%)</span>
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F4F1EA]">
                          <div
                            className={`h-full rounded-full transition-all ${barColor}`}
                            style={{ width: `${Math.max(pct, count > 0 ? 2 : 0)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className={`${CARD_CLASSES.elevated} p-5`}>
                <div className="mb-4 flex items-start justify-between">
                  <div>
                    <div className={LABEL_CLASSES.eyebrow}>Webhooks · 7 jours</div>
                    <h2 className="mt-1 text-[15px] font-semibold text-[#0E1512]">
                      Répartition par provider
                    </h2>
                  </div>
                  <Webhook className="h-4 w-4 text-[#9AA6A0]" aria-hidden />
                </div>
                <div className="mb-4 flex items-end gap-6">
                  <div>
                    <div className={LABEL_CLASSES.eyebrow}>Total</div>
                    <div className="mt-1 font-mono tabular-nums text-[22px] font-bold text-[#0E1512]">
                      {data.windows['7d'].webhooks.total.toLocaleString('fr-FR')}
                    </div>
                  </div>
                  <div>
                    <div className={LABEL_CLASSES.eyebrow}>Traités</div>
                    <div className="mt-1 font-mono tabular-nums text-[22px] font-bold text-[#0B5D35]">
                      {data.windows['7d'].webhooks.processed.toLocaleString('fr-FR')}
                    </div>
                  </div>
                  <div>
                    <div className={LABEL_CLASSES.eyebrow}>En cours</div>
                    <div className="mt-1 font-mono tabular-nums text-[22px] font-bold text-[#B45309]">
                      {data.windows['7d'].webhooks.pending.toLocaleString('fr-FR')}
                    </div>
                  </div>
                </div>
                <div className="space-y-3">
                  {PROVIDERS.map((p) => (
                    <ProviderBar
                      key={p}
                      provider={p}
                      count={data.windows['7d'].webhooks.byProvider[p]}
                      total={data.windows['7d'].webhooks.total}
                    />
                  ))}
                </div>
              </div>
            </section>

            {/* Row 3 : providers config + outbox detail */}
            <section className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1fr]">
              <div className={`${CARD_CLASSES.elevated} p-5`}>
                <div className="mb-4 flex items-start justify-between">
                  <div>
                    <div className={LABEL_CLASSES.eyebrow}>Configuration</div>
                    <h2 className="mt-1 text-[15px] font-semibold text-[#0E1512]">
                      Providers paiements
                    </h2>
                  </div>
                  <CreditCard className="h-4 w-4 text-[#9AA6A0]" aria-hidden />
                </div>
                <ul className="space-y-2">
                  {PROVIDERS.map((p) => (
                    <li
                      key={p}
                      className="flex items-center justify-between rounded-[10px] border border-[#E3DDD2] bg-[#FAF8F4] px-3 py-2"
                    >
                      <span className="font-mono text-[12px] font-semibold uppercase tracking-wider text-[#0E1512]">
                        {PROVIDER_LABEL[p]}
                      </span>
                      {data.providersConfigured[p] ? (
                        <span className={PILL_CLASSES.signature}>
                          <CheckCircle2 className="h-3 w-3" aria-hidden />
                          Configuré
                        </span>
                      ) : (
                        <span className={PILL_CLASSES.neutral}>
                          <XCircle className="h-3 w-3" aria-hidden />
                          Inert
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>

              <div className={`${CARD_CLASSES.elevated} p-5`}>
                <div className="mb-4 flex items-start justify-between">
                  <div>
                    <div className={LABEL_CLASSES.eyebrow}>Dispatcher</div>
                    <h2 className="mt-1 text-[15px] font-semibold text-[#0E1512]">Outbox</h2>
                  </div>
                  <Activity className="h-4 w-4 text-[#9AA6A0]" aria-hidden />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {(
                    [
                      ['PENDING', 'En attente', 'bg-[#F59E0B]'],
                      ['SENT', 'Envoyés', 'bg-[#1FD67A]'],
                      ['FAILED', 'Échoués', 'bg-[#DC2626]'],
                      ['DEAD', 'Dead', 'bg-[#4A5550]'],
                    ] as const
                  ).map(([key, label, dot]) => (
                    <div
                      key={key}
                      className="rounded-[10px] border border-[#E3DDD2] bg-[#FAF8F4] p-3"
                    >
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden />
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#4A5550]">
                          {label}
                        </span>
                      </div>
                      <div className="mt-2 font-mono tabular-nums text-[20px] font-bold text-[#0E1512]">
                        {data.outbox[key].toLocaleString('fr-FR')}
                      </div>
                    </div>
                  ))}
                </div>
                {data.outbox.DEAD > 0 && (
                  <div className="mt-3 flex items-start gap-2 rounded-[10px] border border-[#FCA5A5] bg-[#FEF2F2] p-3">
                    <AlertCircle className="h-4 w-4 shrink-0 text-[#DC2626]" aria-hidden />
                    <p className="text-[11.5px] text-[#92400E]">
                      {data.outbox.DEAD} événement(s) DEAD — inspection requise via le feed outbox.
                    </p>
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

const PROVIDERS: readonly ProviderId[] = ['stripe', 'paypal', 'saspay', 'bictorys'];
