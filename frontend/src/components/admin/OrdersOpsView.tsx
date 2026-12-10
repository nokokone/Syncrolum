'use client';

/**
 * OrdersOpsView — SUPERADMIN orders operations (charter v2 ivoire).
 *
 * Reads /api/admin/orders (paginated, filters on status + provider + search).
 * Cancel action calls POST /api/admin/orders/[id]/cancel which requires
 * SUPERADMIN + CSRF (the `api()` wrapper attaches the CSRF header
 * automatically).
 *
 * Charter v2 primitives: BUTTON_CLASSES, CARD_CLASSES, LABEL_CLASSES,
 * PILL_CLASSES, INPUT_CLASSES, SHELL_CLASSES + IvorySkeletons. Modal confirm
 * for cancel — zero round spinner, zero Sparkles.
 */

import { useEffect, useState, useCallback } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  Filter,
  RefreshCw,
  Search,
  Shield,
  X,
  XCircle,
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

export interface OrderDTO {
  id: string;
  userId: string;
  amount: number;
  currency: string;
  status: string;
  customerEmail: string | null;
  provider: string;
  providerChargeId: string | null;
  paymentUrl: string | null;
  paymentMethod: string | null;
  expiresAt: string | null;
  paidAt: string | null;
  createdAt: string;
}

interface OrderListResponse {
  items: OrderDTO[];
  nextCursor: string | null;
}

type ProviderFilter = 'all' | 'stripe' | 'paypal' | 'saspay' | 'bictorys';
type StatusFilter = 'all' | 'PENDING' | 'PAID' | 'EXPIRED' | 'FAILED' | 'REFUNDED' | 'CANCELLED';

interface OrdersOpsViewProps {
  locale: string;
}

const ZERO_DECIMAL = new Set(['XOF', 'XAF', 'JPY', 'KRW', 'VND']);

function formatAmount(amount: number, currency: string): string {
  const divisor = ZERO_DECIMAL.has(currency) ? 1 : 100;
  const value = amount / divisor;
  return `${value.toLocaleString('fr-FR', {
    minimumFractionDigits: ZERO_DECIMAL.has(currency) ? 0 : 2,
    maximumFractionDigits: ZERO_DECIMAL.has(currency) ? 0 : 2,
  })} ${currency}`;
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

function statusPillClass(status: string): string {
  switch (status) {
    case 'PAID':
      return PILL_CLASSES.signature;
    case 'PENDING':
      return PILL_CLASSES.warning;
    case 'CANCELLED':
    case 'EXPIRED':
    case 'FAILED':
      return PILL_CLASSES.danger;
    case 'REFUNDED':
      return PILL_CLASSES.neutral;
    default:
      return PILL_CLASSES.neutral;
  }
}

function statusIcon(status: string): React.ReactElement {
  if (status === 'PAID') return <CheckCircle2 className="h-3 w-3" aria-hidden />;
  if (status === 'PENDING') return <Clock className="h-3 w-3" aria-hidden />;
  return <XCircle className="h-3 w-3" aria-hidden />;
}

const PROVIDER_PILL: Record<string, string> = {
  stripe:
    'inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[#E3DDD2] bg-white text-[#0E1512] font-mono text-[10px] font-semibold tracking-wider uppercase',
  paypal:
    'inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[#1F2B26] bg-[#0E1512] text-[#F4F1EA] font-mono text-[10px] font-semibold tracking-wider uppercase',
  saspay:
    'inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[#1FD67A]/35 bg-[#1FD67A]/10 text-[#0B5D35] font-mono text-[10px] font-semibold tracking-wider uppercase',
  bictorys:
    'inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[#E3DDD2] bg-[#FAF8F4] text-[#4A5550] font-mono text-[10px] font-semibold tracking-wider uppercase',
};

export function OrdersOpsView({ locale: _locale }: OrdersOpsViewProps): React.JSX.Element {
  const [items, setItems] = useState<OrderDTO[] | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState<boolean>(false);

  const [providerFilter, setProviderFilter] = useState<ProviderFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');

  // Cancel modal state
  const [cancelTarget, setCancelTarget] = useState<OrderDTO | null>(null);
  const [cancelReason, setCancelReason] = useState<string>('');
  const [cancelling, setCancelling] = useState<boolean>(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const buildQuery = useCallback(
    (cursor: string | null): string => {
      const params = new URLSearchParams();
      if (providerFilter !== 'all') params.set('provider', providerFilter);
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (cursor) params.set('cursor', cursor);
      params.set('limit', '25');
      return params.toString();
    },
    [providerFilter, statusFilter, debouncedSearch],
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
        const res = await api<OrderListResponse>(`/api/admin/orders?${buildQuery(opts.cursor)}`);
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

  const openCancel = useCallback((order: OrderDTO): void => {
    setCancelTarget(order);
    setCancelReason('');
    setCancelError(null);
  }, []);

  const closeCancel = useCallback((): void => {
    if (cancelling) return;
    setCancelTarget(null);
    setCancelReason('');
    setCancelError(null);
  }, [cancelling]);

  const confirmCancel = useCallback(async (): Promise<void> => {
    if (!cancelTarget || cancelReason.trim().length < 3) {
      setCancelError('Merci de fournir une raison (3 caractères min).');
      return;
    }
    try {
      setCancelling(true);
      setCancelError(null);
      await api(`/api/admin/orders/${cancelTarget.id}/cancel`, {
        method: 'POST',
        body: { reason: cancelReason.trim() },
      });
      setItems((prev) =>
        prev
          ? prev.map((o) => (o.id === cancelTarget.id ? { ...o, status: 'CANCELLED' } : o))
          : prev,
      );
      setCancelTarget(null);
      setCancelReason('');
    } catch (err) {
      if (err instanceof ApiError) {
        switch (err.code) {
          case 'ORDER_NOT_FOUND':
            setCancelError('Commande introuvable (peut-être déjà supprimée).');
            break;
          case 'ORDER_NOT_CANCELLABLE':
            setCancelError('Impossible : la commande n’est plus dans un état PENDING.');
            break;
          case 'SUPERADMIN_REQUIRED':
            setCancelError('Rôle SUPERADMIN requis pour annuler une commande.');
            break;
          default:
            setCancelError(err.message);
        }
      } else {
        setCancelError(err instanceof Error ? err.message : 'Erreur serveur');
      }
    } finally {
      setCancelling(false);
    }
  }, [cancelTarget, cancelReason]);

  return (
    <div className={SHELL_CLASSES.page}>
      <div className={SHELL_CLASSES.contentColumn}>
        <PaymentsSubNav current="orders" />
        <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-[26px] font-bold tracking-tight text-[#0E1512]">
              Opérations commandes
            </h1>
            <p className="mt-1 max-w-[62ch] text-[13px] text-[#4A5550]">
              Recherche + annulation SUPERADMIN des commandes bloquées. L&apos;annulation marque la
              commande CANCELLED (updateMany atomique conditional sur status=PENDING) et écrit une
              ligne audit dans la même transaction.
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
              <label className={LABEL_CLASSES.eyebrow} htmlFor="orders-search">
                <Search className="mr-1 inline h-3 w-3" aria-hidden />
                Recherche (email / id / providerChargeId)
              </label>
              <input
                id="orders-search"
                type="text"
                placeholder="customer@example.com, cs_live_…, order_…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`${INPUT_CLASSES.base} mt-1`}
              />
            </div>
            <div>
              <label className={LABEL_CLASSES.eyebrow} htmlFor="orders-provider">
                <Filter className="mr-1 inline h-3 w-3" aria-hidden />
                Provider
              </label>
              <select
                id="orders-provider"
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
              <label className={LABEL_CLASSES.eyebrow} htmlFor="orders-status">
                <CreditCard className="mr-1 inline h-3 w-3" aria-hidden />
                Statut
              </label>
              <select
                id="orders-status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                className={`${INPUT_CLASSES.select} mt-1`}
              >
                <option value="all">Tous</option>
                <option value="PENDING">Pending</option>
                <option value="PAID">Paid</option>
                <option value="CANCELLED">Cancelled</option>
                <option value="EXPIRED">Expired</option>
                <option value="FAILED">Failed</option>
                <option value="REFUNDED">Refunded</option>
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
              <CreditCard className="mx-auto h-8 w-8 text-[#9AA6A0]" aria-hidden />
              <p className="mt-3 text-[13px] font-medium text-[#0E1512]">Aucune commande</p>
              <p className="mt-1 text-[12px] text-[#6E7A74]">Ajuste les filtres ou la recherche.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-[12px] border border-[#E3DDD2]">
              <table className="w-full min-w-[840px] text-left">
                <thead className="bg-[#FAF8F4]">
                  <tr>
                    <th className={`${LABEL_CLASSES.eyebrow} px-4 py-3`}>Provider</th>
                    <th className={`${LABEL_CLASSES.eyebrow} px-4 py-3`}>Client</th>
                    <th className={`${LABEL_CLASSES.eyebrow} px-4 py-3 text-right`}>Montant</th>
                    <th className={`${LABEL_CLASSES.eyebrow} px-4 py-3`}>Statut</th>
                    <th className={`${LABEL_CLASSES.eyebrow} px-4 py-3 text-right`}>Créée</th>
                    <th className={`${LABEL_CLASSES.eyebrow} px-4 py-3 text-right`}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((o, idx) => (
                    <tr
                      key={o.id}
                      className={
                        idx < items.length - 1
                          ? 'border-b border-[#E3DDD2] hover:bg-[#FAF8F4]'
                          : 'hover:bg-[#FAF8F4]'
                      }
                    >
                      <td className="px-4 py-3">
                        <span
                          className={
                            PROVIDER_PILL[o.provider.toLowerCase()] ?? PROVIDER_PILL.bictorys
                          }
                        >
                          {o.provider}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-[13px] text-[#0E1512]">
                          {o.customerEmail ?? <span className="text-[#9AA6A0]">(sans email)</span>}
                        </div>
                        <code className="font-mono text-[10.5px] text-[#9AA6A0]" title={o.id}>
                          {o.id.slice(0, 22)}…
                        </code>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[13px] text-[#0E1512]">
                        {formatAmount(o.amount, o.currency)}
                      </td>
                      <td className="px-4 py-3">
                        <span className={statusPillClass(o.status)}>
                          {statusIcon(o.status)}
                          {o.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[11.5px] tabular-nums text-[#6E7A74]">
                        {formatRelative(o.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {o.status === 'PENDING' ? (
                          <button
                            type="button"
                            onClick={() => openCancel(o)}
                            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#FCA5A5] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#DC2626] transition hover:bg-[#FEF2F2]"
                          >
                            <XCircle className="h-3.5 w-3.5" aria-hidden />
                            Annuler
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

      {cancelTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1512]/50 p-4 backdrop-blur-sm"
          onClick={closeCancel}
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-modal-title"
        >
          <div
            className="w-full max-w-md rounded-[20px] border border-[#E3DDD2] bg-white p-6 shadow-[0_20px_60px_-10px_rgba(14,21,18,0.35)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <div className={LABEL_CLASSES.eyebrow}>Confirmation</div>
                <h2
                  id="cancel-modal-title"
                  className="mt-1 text-[18px] font-bold tracking-tight text-[#0E1512]"
                >
                  Annuler la commande ?
                </h2>
              </div>
              <button
                type="button"
                onClick={closeCancel}
                disabled={cancelling}
                className="rounded-full p-1 text-[#6E7A74] transition hover:bg-[#FAF8F4] disabled:opacity-40"
                aria-label="Fermer"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <div className="mb-4 rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] p-3">
              <div className="flex items-center justify-between gap-2">
                <code className="font-mono text-[11.5px] text-[#4A5550]">{cancelTarget.id}</code>
                <span
                  className={
                    PROVIDER_PILL[cancelTarget.provider.toLowerCase()] ?? PROVIDER_PILL.bictorys
                  }
                >
                  {cancelTarget.provider}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-[13px]">
                <span className="text-[#4A5550]">
                  {cancelTarget.customerEmail ?? '(sans email)'}
                </span>
                <span className="font-mono tabular-nums font-semibold text-[#0E1512]">
                  {formatAmount(cancelTarget.amount, cancelTarget.currency)}
                </span>
              </div>
            </div>
            <div className="mb-4 flex gap-2 rounded-[12px] border border-[#FDE68A] bg-[#FFFBEB] p-3">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#D97706]" aria-hidden />
              <p className="text-[12px] text-[#92400E]">
                Action irréversible. Le provider n&apos;est pas notifié — si un webhook final arrive
                après coup, il sera dédupliqué par la factory et loggué.
              </p>
            </div>
            <label className={LABEL_CLASSES.eyebrow} htmlFor="cancel-reason">
              Raison (audit log)
            </label>
            <textarea
              id="cancel-reason"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Ex. Client a demandé par téléphone, doublon manuel…"
              rows={3}
              maxLength={500}
              disabled={cancelling}
              className={`${INPUT_CLASSES.textarea} mt-1`}
            />
            {cancelError && (
              <div className="mt-3 rounded-[10px] border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-[12px] text-[#DC2626]">
                {cancelError}
              </div>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeCancel}
                disabled={cancelling}
                className={BUTTON_CLASSES.ghost}
              >
                Retour
              </button>
              <button
                type="button"
                onClick={confirmCancel}
                disabled={cancelling || cancelReason.trim().length < 3}
                className={BUTTON_CLASSES.destructive}
              >
                <XCircle className="h-4 w-4" aria-hidden />
                {cancelling ? 'Annulation…' : 'Confirmer annulation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
