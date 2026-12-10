'use client';

/**
 * WebhookFeedView — SUPERADMIN webhook monitoring (charter v2 ivoire).
 *
 * Paginated feed of /api/admin/payments/webhooks. Filters: provider,
 * eventType substring, processed/pending. "Load more" cursor pagination
 * (no numeric pages — mirrors admin/outbox pattern).
 *
 * Charter v2 primitives: BUTTON_CLASSES, CARD_CLASSES, LABEL_CLASSES,
 * PILL_CLASSES, INPUT_CLASSES, SHELL_CLASSES + SkeletonBlock /
 * TableSkeleton. One signature-green CTA ("Rafraîchir"); other actions
 * live as ghost buttons in the toolbar. No round spinners.
 */

import { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, Clock, Filter, RefreshCw, Search, Shield, Webhook } from 'lucide-react';
import {
  BUTTON_CLASSES,
  CARD_CLASSES,
  INPUT_CLASSES,
  LABEL_CLASSES,
  PILL_CLASSES,
  SHELL_CLASSES,
} from '@/config/syncrolumDesignSystem';
import { SkeletonBlock, TableSkeleton } from '@/components/ui/IvorySkeletons';
import { PaymentsSubNav } from '@/components/admin/PaymentsSubNav';
import { api, ApiError } from '@/lib/api';
import type {
  WebhookLogDTO,
  WebhookLogListResponse,
} from '@/app/api/admin/payments/webhooks/route';

export type { WebhookLogDTO };

type ProviderFilter = 'all' | 'stripe' | 'paypal' | 'saspay' | 'bictorys';
type ProcessedFilter = 'all' | 'processed' | 'pending';

interface WebhookFeedViewProps {
  locale: string;
}

const PROVIDER_PILL_CLASS: Record<string, string> = {
  stripe:
    'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[#E3DDD2] bg-white text-[#0E1512] font-mono text-[10px] font-semibold tracking-wider uppercase',
  paypal:
    'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[#1F2B26] bg-[#0E1512] text-[#F4F1EA] font-mono text-[10px] font-semibold tracking-wider uppercase',
  saspay:
    'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[#1FD67A]/35 bg-[#1FD67A]/10 text-[#0B5D35] font-mono text-[10px] font-semibold tracking-wider uppercase',
  bictorys:
    'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[#E3DDD2] bg-[#FAF8F4] text-[#4A5550] font-mono text-[10px] font-semibold tracking-wider uppercase',
};

function providerPillClass(provider: string): string {
  return (
    PROVIDER_PILL_CLASS[provider.toLowerCase()] ??
    'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[#E3DDD2] bg-white text-[#4A5550] font-mono text-[10px] font-semibold tracking-wider uppercase'
  );
}

function formatRelative(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const sec = Math.floor(diffMs / 1000);
  if (sec < 60) return `il y a ${sec}s`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `il y a ${min} min`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `il y a ${hr} h`;
  const day = Math.floor(hr / 24);
  return `il y a ${day} j`;
}

function truncate(s: string, max: number): string {
  if (s.length <= max) return s;
  return `${s.slice(0, max - 1)}…`;
}

export function WebhookFeedView({ locale: _locale }: WebhookFeedViewProps): React.JSX.Element {
  const [items, setItems] = useState<WebhookLogDTO[] | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState<boolean>(false);

  const [providerFilter, setProviderFilter] = useState<ProviderFilter>('all');
  const [processedFilter, setProcessedFilter] = useState<ProcessedFilter>('all');
  const [eventTypeQuery, setEventTypeQuery] = useState<string>('');
  const [debouncedEventType, setDebouncedEventType] = useState<string>('');

  // Debounce the eventType search (300ms) — avoids firing on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedEventType(eventTypeQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [eventTypeQuery]);

  const buildQuery = useCallback(
    (cursor: string | null): string => {
      const params = new URLSearchParams();
      if (providerFilter !== 'all') params.set('provider', providerFilter);
      if (processedFilter !== 'all') params.set('processed', processedFilter);
      if (debouncedEventType) params.set('eventType', debouncedEventType);
      if (cursor) params.set('cursor', cursor);
      params.set('limit', '25');
      return params.toString();
    },
    [providerFilter, processedFilter, debouncedEventType],
  );

  const load = useCallback(
    async (opts: { cursor: string | null; append: boolean }): Promise<void> => {
      try {
        if (!opts.append) {
          setItems(null);
          setError(null);
          setForbidden(false);
        } else {
          setLoadingMore(true);
        }
        const res = await api<WebhookLogListResponse>(
          `/api/admin/payments/webhooks?${buildQuery(opts.cursor)}`,
        );
        setItems((prev) => (opts.append && prev ? [...prev, ...res.items] : res.items));
        setNextCursor(res.nextCursor);
      } catch (err) {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          setForbidden(true);
          setItems([]);
          setNextCursor(null);
          return;
        }
        const msg = err instanceof Error ? err.message : 'Erreur de chargement';
        setError(msg);
        setItems([]);
        setNextCursor(null);
      } finally {
        setLoadingMore(false);
      }
    },
    [buildQuery],
  );

  useEffect(() => {
    void load({ cursor: null, append: false });
  }, [load]);

  const refresh = useCallback((): void => {
    void load({ cursor: null, append: false });
  }, [load]);

  const loadMore = useCallback((): void => {
    if (!nextCursor || loadingMore) return;
    void load({ cursor: nextCursor, append: true });
  }, [nextCursor, loadingMore, load]);

  return (
    <div className={SHELL_CLASSES.page}>
      <div className={SHELL_CLASSES.contentColumn}>
        <PaymentsSubNav current="webhooks" />
        <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-[26px] font-bold tracking-tight text-[#0E1512]">Feed webhooks</h1>
            <p className="mt-1 max-w-[62ch] text-[13px] text-[#4A5550]">
              Flux en direct des événements reçus par Stripe, PayPal, Saspay et Bictorys. Utilise
              ces logs pour vérifier qu&apos;un provider livre, repérer les doublons (processedAt
              null + row existante = tx en cours) et confronter aux dashboards provider.
            </p>
          </div>
          <button type="button" onClick={refresh} className={BUTTON_CLASSES.primary}>
            <RefreshCw className="h-4 w-4" aria-hidden />
            Rafraîchir
          </button>
        </header>

        <section className={`${CARD_CLASSES.elevated} p-5 lg:p-6`}>
          <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-[1fr_200px_200px]">
            <div>
              <label className={LABEL_CLASSES.eyebrow} htmlFor="webhook-event-type">
                <Search className="mr-1 inline h-3 w-3" aria-hidden />
                Filtrer par eventType
              </label>
              <input
                id="webhook-event-type"
                type="text"
                placeholder="checkout.session.completed, PAYMENT.CAPTURE.COMPLETED…"
                value={eventTypeQuery}
                onChange={(e) => setEventTypeQuery(e.target.value)}
                className={`${INPUT_CLASSES.base} mt-1`}
              />
            </div>
            <div>
              <label className={LABEL_CLASSES.eyebrow} htmlFor="webhook-provider">
                <Filter className="mr-1 inline h-3 w-3" aria-hidden />
                Provider
              </label>
              <select
                id="webhook-provider"
                value={providerFilter}
                onChange={(e) => setProviderFilter(e.target.value as ProviderFilter)}
                className={`${INPUT_CLASSES.select} mt-1`}
              >
                <option value="all">Tous</option>
                <option value="stripe">Stripe</option>
                <option value="paypal">PayPal</option>
                <option value="saspay">Saspay</option>
                <option value="bictorys">Bictorys</option>
              </select>
            </div>
            <div>
              <label className={LABEL_CLASSES.eyebrow} htmlFor="webhook-processed">
                <CheckCircle2 className="mr-1 inline h-3 w-3" aria-hidden />
                Statut
              </label>
              <select
                id="webhook-processed"
                value={processedFilter}
                onChange={(e) => setProcessedFilter(e.target.value as ProcessedFilter)}
                className={`${INPUT_CLASSES.select} mt-1`}
              >
                <option value="all">Tous</option>
                <option value="processed">Traités</option>
                <option value="pending">En cours</option>
              </select>
            </div>
          </div>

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
          ) : items === null ? (
            <TableSkeleton rows={8} />
          ) : items.length === 0 ? (
            <div className="rounded-[12px] border border-dashed border-[#E3DDD2] bg-[#FAF8F4] p-10 text-center">
              <Webhook className="mx-auto h-8 w-8 text-[#9AA6A0]" aria-hidden />
              <p className="mt-3 text-[13px] font-medium text-[#0E1512]">Aucun webhook reçu</p>
              <p className="mt-1 text-[12px] text-[#6E7A74]">
                Ajuste les filtres ou attends la prochaine livraison provider.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-[12px] border border-[#E3DDD2]">
              <table className="w-full text-left">
                <thead className="bg-[#FAF8F4]">
                  <tr>
                    <th className={`${LABEL_CLASSES.eyebrow} px-4 py-3`}>Provider</th>
                    <th className={`${LABEL_CLASSES.eyebrow} px-4 py-3`}>Event type</th>
                    <th className={`${LABEL_CLASSES.eyebrow} px-4 py-3`}>External id</th>
                    <th className={`${LABEL_CLASSES.eyebrow} px-4 py-3`}>Statut</th>
                    <th className={`${LABEL_CLASSES.eyebrow} px-4 py-3 text-right`}>Reçu</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((w, idx) => {
                    const processed = Boolean(w.processedAt);
                    return (
                      <tr
                        key={w.id}
                        className={
                          idx < items.length - 1
                            ? 'border-b border-[#E3DDD2] hover:bg-[#FAF8F4]'
                            : 'hover:bg-[#FAF8F4]'
                        }
                      >
                        <td className="px-4 py-3">
                          <span className={providerPillClass(w.provider)}>{w.provider}</span>
                        </td>
                        <td className="px-4 py-3">
                          <code className="font-mono text-[12px] text-[#0E1512]">
                            {w.eventType}
                          </code>
                        </td>
                        <td className="px-4 py-3">
                          <code
                            className="font-mono text-[11.5px] text-[#4A5550]"
                            title={w.externalId}
                          >
                            {truncate(w.externalId, 24)}
                          </code>
                        </td>
                        <td className="px-4 py-3">
                          {processed ? (
                            <span className={PILL_CLASSES.signature}>
                              <CheckCircle2 className="h-3 w-3" aria-hidden />
                              Traité
                            </span>
                          ) : (
                            <span className={PILL_CLASSES.warning}>
                              <Clock className="h-3 w-3" aria-hidden />
                              En cours
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-[11.5px] tabular-nums text-[#6E7A74]">
                          {formatRelative(w.createdAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {nextCursor && !loadingMore && items && items.length > 0 && (
            <div className="mt-5 flex justify-center">
              <button type="button" onClick={loadMore} className={BUTTON_CLASSES.secondary}>
                Charger plus
              </button>
            </div>
          )}
          {loadingMore && (
            <div className="mt-5 space-y-2">
              <SkeletonBlock className="h-12 w-full rounded-[10px]" />
              <SkeletonBlock className="h-12 w-full rounded-[10px]" />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
