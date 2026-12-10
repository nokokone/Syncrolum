'use client';

/**
 * OutboxOpsView — SUPERADMIN outbox operations (charter v2 ivoire).
 *
 * Reads /api/admin/outbox (paginated, filters on status + kind) and calls
 * POST /api/admin/outbox/[id]/requeue (DEAD → PENDING + attempts=0, same
 * pattern as the orders/cancel modal). Only DEAD events show a requeue
 * button — FAILED is still under auto-retry by the dispatcher.
 *
 * Charter v2 strict : ivoire shell, 4 status dots (PENDING/SENT/FAILED/
 * DEAD), raw lastError in a mono code box when present. Zéro Sparkles,
 * zéro spinner rond.
 */

import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Filter,
  Hash,
  RefreshCw,
  Shield,
  X,
  Zap,
} from 'lucide-react';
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

export interface OutboxEventDTO {
  id: string;
  kind: string;
  payload: unknown;
  status: string;
  attempts: number;
  lastError: string | null;
  scheduledAt: string;
  sentAt: string | null;
  createdAt: string;
}

interface OutboxListResponse {
  items: OutboxEventDTO[];
  nextCursor: string | null;
}

type StatusFilter = 'all' | 'PENDING' | 'SENT' | 'FAILED' | 'DEAD';

interface OutboxOpsViewProps {
  locale: string;
}

function formatRelative(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const sec = Math.floor(diffMs / 1000);
  if (sec < 0) return 'dans l’avenir';
  if (sec < 60) return `il y a ${sec}s`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `il y a ${min} min`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `il y a ${hr} h`;
  const day = Math.floor(hr / 24);
  return `il y a ${day} j`;
}

function statusPill(status: string): React.JSX.Element {
  switch (status) {
    case 'SENT':
      return (
        <span className={PILL_CLASSES.signature}>
          <CheckCircle2 className="h-3 w-3" aria-hidden />
          Envoyé
        </span>
      );
    case 'PENDING':
      return (
        <span className={PILL_CLASSES.warning}>
          <Activity className="h-3 w-3" aria-hidden />
          Pending
        </span>
      );
    case 'FAILED':
      return (
        <span className={PILL_CLASSES.danger}>
          <AlertCircle className="h-3 w-3" aria-hidden />
          Failed
        </span>
      );
    case 'DEAD':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1F2B26] bg-[#0E1512] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FCA5A5]">
          <AlertTriangle className="h-3 w-3" aria-hidden />
          Dead
        </span>
      );
    default:
      return <span className={PILL_CLASSES.neutral}>{status}</span>;
  }
}

export function OutboxOpsView({ locale: _locale }: OutboxOpsViewProps): React.JSX.Element {
  const [items, setItems] = useState<OutboxEventDTO[] | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState<boolean>(false);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [kindQuery, setKindQuery] = useState<string>('');
  const [debouncedKind, setDebouncedKind] = useState<string>('');

  // Requeue modal state
  const [requeueTarget, setRequeueTarget] = useState<OutboxEventDTO | null>(null);
  const [requeueing, setRequeueing] = useState<boolean>(false);
  const [requeueError, setRequeueError] = useState<string | null>(null);

  // Inspect modal state (payload + full lastError)
  const [inspectTarget, setInspectTarget] = useState<OutboxEventDTO | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedKind(kindQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [kindQuery]);

  const buildQuery = useCallback(
    (cursor: string | null): string => {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (debouncedKind) params.set('kind', debouncedKind);
      if (cursor) params.set('cursor', cursor);
      params.set('limit', '25');
      return params.toString();
    },
    [statusFilter, debouncedKind],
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
        const res = await api<OutboxListResponse>(`/api/admin/outbox?${buildQuery(opts.cursor)}`);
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

  const openRequeue = useCallback((event: OutboxEventDTO): void => {
    setRequeueTarget(event);
    setRequeueError(null);
  }, []);

  const closeRequeue = useCallback((): void => {
    if (requeueing) return;
    setRequeueTarget(null);
    setRequeueError(null);
  }, [requeueing]);

  const confirmRequeue = useCallback(async (): Promise<void> => {
    if (!requeueTarget) return;
    try {
      setRequeueing(true);
      setRequeueError(null);
      await api(`/api/admin/outbox/${requeueTarget.id}/requeue`, {
        method: 'POST',
        body: {},
      });
      setItems((prev) =>
        prev
          ? prev.map((e) =>
              e.id === requeueTarget.id
                ? { ...e, status: 'PENDING', attempts: 0, lastError: null }
                : e,
            )
          : prev,
      );
      setRequeueTarget(null);
    } catch (err) {
      if (err instanceof ApiError) {
        switch (err.code) {
          case 'OUTBOX_NOT_FOUND':
            setRequeueError('Événement introuvable.');
            break;
          case 'OUTBOX_NOT_DEAD':
            setRequeueError(
              'Cet événement n’est plus en DEAD — rafraîchir la liste pour voir son état actuel.',
            );
            break;
          case 'SUPERADMIN_REQUIRED':
            setRequeueError('Rôle SUPERADMIN requis pour requeue.');
            break;
          default:
            setRequeueError(err.message);
        }
      } else {
        setRequeueError(err instanceof Error ? err.message : 'Erreur serveur');
      }
    } finally {
      setRequeueing(false);
    }
  }, [requeueTarget]);

  return (
    <div className={SHELL_CLASSES.page}>
      <div className={SHELL_CLASSES.contentColumn}>
        <PaymentsSubNav current="outbox" />
        <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-[26px] font-bold tracking-tight text-[#0E1512]">
              Dispatcher outbox
            </h1>
            <p className="mt-1 max-w-[62ch] text-[13px] text-[#4A5550]">
              Flux des événements outbox (emails, notifications, side-effects des webhooks). FAILED
              reste sous auto-retry du dispatcher ; DEAD atteint le seuil MAX_ATTEMPTS et demande
              une action manuelle — fix la cause racine puis requeue pour re-déclencher au prochain
              tick cron.
            </p>
          </div>
          <button type="button" onClick={refresh} className={BUTTON_CLASSES.primary}>
            <RefreshCw className="h-4 w-4" aria-hidden />
            Rafraîchir
          </button>
        </header>

        <section className={`${CARD_CLASSES.elevated} p-5 lg:p-6`}>
          <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-[1fr_220px]">
            <div>
              <label className={LABEL_CLASSES.eyebrow} htmlFor="outbox-kind">
                <Hash className="mr-1 inline h-3 w-3" aria-hidden />
                Kind (dispatcher routing key)
              </label>
              <input
                id="outbox-kind"
                type="text"
                placeholder="email.payment_confirmation, notification.payment_received…"
                value={kindQuery}
                onChange={(e) => setKindQuery(e.target.value)}
                className={`${INPUT_CLASSES.base} mt-1`}
              />
            </div>
            <div>
              <label className={LABEL_CLASSES.eyebrow} htmlFor="outbox-status">
                <Filter className="mr-1 inline h-3 w-3" aria-hidden />
                Statut
              </label>
              <select
                id="outbox-status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                className={`${INPUT_CLASSES.select} mt-1`}
              >
                <option value="all">Tous</option>
                <option value="PENDING">Pending</option>
                <option value="SENT">Sent</option>
                <option value="FAILED">Failed</option>
                <option value="DEAD">Dead (action requise)</option>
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
              <Activity className="mx-auto h-8 w-8 text-[#9AA6A0]" aria-hidden />
              <p className="mt-3 text-[13px] font-medium text-[#0E1512]">Aucun événement</p>
              <p className="mt-1 text-[12px] text-[#6E7A74]">
                File vide ou aucun résultat pour ces filtres.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-[12px] border border-[#E3DDD2]">
              <table className="w-full min-w-[840px] text-left">
                <thead className="bg-[#FAF8F4]">
                  <tr>
                    <th className={`${LABEL_CLASSES.eyebrow} px-4 py-3`}>Statut</th>
                    <th className={`${LABEL_CLASSES.eyebrow} px-4 py-3`}>Kind</th>
                    <th className={`${LABEL_CLASSES.eyebrow} px-4 py-3 text-right`}>Tentatives</th>
                    <th className={`${LABEL_CLASSES.eyebrow} px-4 py-3`}>Dernière erreur</th>
                    <th className={`${LABEL_CLASSES.eyebrow} px-4 py-3 text-right`}>Créé</th>
                    <th className={`${LABEL_CLASSES.eyebrow} px-4 py-3 text-right`}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((e, idx) => (
                    <tr
                      key={e.id}
                      className={
                        idx < items.length - 1
                          ? 'border-b border-[#E3DDD2] hover:bg-[#FAF8F4]'
                          : 'hover:bg-[#FAF8F4]'
                      }
                    >
                      <td className="px-4 py-3">{statusPill(e.status)}</td>
                      <td className="px-4 py-3">
                        <code className="font-mono text-[12px] text-[#0E1512]">{e.kind}</code>
                        <div className="mt-0.5 font-mono text-[10.5px] text-[#9AA6A0]" title={e.id}>
                          {e.id.slice(0, 22)}…
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[12.5px] text-[#0E1512]">
                        {e.attempts}
                      </td>
                      <td className="px-4 py-3">
                        {e.lastError ? (
                          <button
                            type="button"
                            onClick={() => setInspectTarget(e)}
                            className="max-w-[260px] truncate text-left font-mono text-[11px] text-[#DC2626] underline-offset-2 hover:underline"
                            title="Voir l’erreur complète"
                          >
                            {e.lastError.slice(0, 50)}
                            {e.lastError.length > 50 ? '…' : ''}
                          </button>
                        ) : (
                          <span className="text-[11.5px] text-[#9AA6A0]">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[11.5px] tabular-nums text-[#6E7A74]">
                        {formatRelative(e.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {e.status === 'DEAD' ? (
                          <button
                            type="button"
                            onClick={() => openRequeue(e)}
                            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#1FD67A]/40 bg-[#1FD67A]/10 px-3 py-1.5 text-[12px] font-semibold text-[#0B5D35] transition hover:bg-[#1FD67A]/20"
                          >
                            <Zap className="h-3.5 w-3.5" aria-hidden />
                            Requeue
                          </button>
                        ) : (
                          <span className="text-[11.5px] text-[#9AA6A0]">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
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

      {requeueTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1512]/50 p-4 backdrop-blur-sm"
          onClick={closeRequeue}
          role="dialog"
          aria-modal="true"
          aria-labelledby="requeue-modal-title"
        >
          <div
            className="w-full max-w-md rounded-[20px] border border-[#E3DDD2] bg-white p-6 shadow-[0_20px_60px_-10px_rgba(14,21,18,0.35)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <div className={LABEL_CLASSES.eyebrow}>Confirmation</div>
                <h2
                  id="requeue-modal-title"
                  className="mt-1 text-[18px] font-bold tracking-tight text-[#0E1512]"
                >
                  Requeue cet événement ?
                </h2>
              </div>
              <button
                type="button"
                onClick={closeRequeue}
                disabled={requeueing}
                className="rounded-full p-1 text-[#6E7A74] transition hover:bg-[#FAF8F4] disabled:opacity-40"
                aria-label="Fermer"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <div className="mb-4 rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] p-3">
              <div className="flex items-center justify-between gap-2">
                <code className="font-mono text-[12px] text-[#0E1512]">{requeueTarget.kind}</code>
                {statusPill(requeueTarget.status)}
              </div>
              <div className="mt-2 flex items-center justify-between text-[11.5px] text-[#4A5550]">
                <span>
                  Tentatives : <strong className="font-mono">{requeueTarget.attempts}</strong>
                </span>
                <code className="font-mono text-[10.5px] text-[#9AA6A0]">{requeueTarget.id}</code>
              </div>
            </div>
            {requeueTarget.lastError && (
              <div className="mb-4 rounded-[10px] border border-[#E3DDD2] bg-[#FEF2F2] p-3">
                <div className={LABEL_CLASSES.eyebrow}>Dernière erreur</div>
                <pre className="mt-1 max-h-32 overflow-auto whitespace-pre-wrap break-words font-mono text-[11px] text-[#92400E]">
                  {requeueTarget.lastError}
                </pre>
              </div>
            )}
            <div className="mb-4 flex gap-2 rounded-[12px] border border-[#1FD67A]/35 bg-[#1FD67A]/10 p-3">
              <Zap className="h-4 w-4 shrink-0 text-[#0B5D35]" aria-hidden />
              <p className="text-[12px] text-[#0B5D35]">
                Reset tentatives=0 + lastError=null + scheduledAt=now. Le prochain tick du cron
                outbox-drain (1 min) le redispatche. Assure-toi d&apos;avoir corrigé la cause racine
                avant de requeue.
              </p>
            </div>
            {requeueError && (
              <div className="mb-3 rounded-[10px] border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-[12px] text-[#DC2626]">
                {requeueError}
              </div>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeRequeue}
                disabled={requeueing}
                className={BUTTON_CLASSES.ghost}
              >
                Retour
              </button>
              <button
                type="button"
                onClick={confirmRequeue}
                disabled={requeueing}
                className={BUTTON_CLASSES.primary}
              >
                <Zap className="h-4 w-4" aria-hidden />
                {requeueing ? 'Requeue…' : 'Confirmer requeue'}
              </button>
            </div>
          </div>
        </div>
      )}

      {inspectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1512]/50 p-4 backdrop-blur-sm"
          onClick={() => setInspectTarget(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="inspect-modal-title"
        >
          <div
            className="w-full max-w-2xl rounded-[20px] border border-[#E3DDD2] bg-white p-6 shadow-[0_20px_60px_-10px_rgba(14,21,18,0.35)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <div className={LABEL_CLASSES.eyebrow}>Inspection</div>
                <h2
                  id="inspect-modal-title"
                  className="mt-1 text-[18px] font-bold tracking-tight text-[#0E1512]"
                >
                  <code className="font-mono text-[14px]">{inspectTarget.kind}</code>
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectTarget(null)}
                className="rounded-full p-1 text-[#6E7A74] transition hover:bg-[#FAF8F4]"
                aria-label="Fermer"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            {inspectTarget.lastError && (
              <div className="mb-4">
                <div className={LABEL_CLASSES.eyebrow}>Erreur complète</div>
                <pre className="mt-1 max-h-60 overflow-auto rounded-[10px] border border-[#FCA5A5] bg-[#FEF2F2] p-3 font-mono text-[11.5px] text-[#92400E] whitespace-pre-wrap break-words">
                  {inspectTarget.lastError}
                </pre>
              </div>
            )}
            <div>
              <div className={LABEL_CLASSES.eyebrow}>Payload</div>
              <pre className="mt-1 max-h-96 overflow-auto rounded-[10px] border border-[#E3DDD2] bg-[#FAF8F4] p-3 font-mono text-[11.5px] text-[#0E1512] whitespace-pre-wrap break-words">
                {JSON.stringify(inspectTarget.payload, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
