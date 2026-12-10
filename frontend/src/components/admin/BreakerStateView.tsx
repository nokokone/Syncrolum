'use client';

/**
 * BreakerStateView — SUPERADMIN circuit breaker panel (charter v2 ivoire).
 *
 * Reads /api/admin/payments/breaker — one row per provider with
 * state (CLOSED/HALF_OPEN/OPEN) + failures-in-window + retryAt. Reset
 * button (SUPERADMIN) calls POST /[provider]/reset, DELs the 3 Redis
 * keys fleet-wide, logs AdminAction. If Redis is unavailable the UI
 * surfaces the caveat prominently — "in-memory per-pod" state cannot
 * be reported through this endpoint.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Database,
  RefreshCw,
  Shield,
  X,
  Zap,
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
import type {
  BreakerStateResponse,
  ProviderBreakerDTO,
} from '@/app/api/admin/payments/breaker/route';

interface BreakerStateViewProps {
  locale: string;
}

const PROVIDER_LABEL: Record<ProviderBreakerDTO['provider'], string> = {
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

function statePill(state: ProviderBreakerDTO['state']): React.JSX.Element {
  switch (state) {
    case 'CLOSED':
      return (
        <span className={PILL_CLASSES.signature}>
          <CheckCircle2 className="h-3 w-3" aria-hidden />
          Closed
        </span>
      );
    case 'HALF_OPEN':
      return (
        <span className={PILL_CLASSES.warning}>
          <Clock className="h-3 w-3" aria-hidden />
          Half-open
        </span>
      );
    case 'OPEN':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1F2B26] bg-[#0E1512] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FCA5A5]">
          <AlertTriangle className="h-3 w-3" aria-hidden />
          Open
        </span>
      );
    default:
      return <span className={PILL_CLASSES.neutral}>{state}</span>;
  }
}

export function BreakerStateView({ locale: _locale }: BreakerStateViewProps): React.JSX.Element {
  const [data, setData] = useState<BreakerStateResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState<boolean>(false);

  // Reset modal state
  const [resetTarget, setResetTarget] = useState<ProviderBreakerDTO | null>(null);
  const [resetting, setResetting] = useState<boolean>(false);
  const [resetError, setResetError] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    try {
      setLoading(true);
      setError(null);
      setForbidden(false);
      const res = await api<BreakerStateResponse>('/api/admin/payments/breaker');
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

  const openReset = useCallback((p: ProviderBreakerDTO): void => {
    setResetTarget(p);
    setResetError(null);
  }, []);

  const closeReset = useCallback((): void => {
    if (resetting) return;
    setResetTarget(null);
    setResetError(null);
  }, [resetting]);

  const confirmReset = useCallback(async (): Promise<void> => {
    if (!resetTarget) return;
    try {
      setResetting(true);
      setResetError(null);
      await api(`/api/admin/payments/breaker/${resetTarget.provider}/reset`, {
        method: 'POST',
        body: {},
      });
      setResetTarget(null);
      // Refresh snapshot so the row reflects CLOSED post-reset
      await load();
    } catch (err) {
      if (err instanceof ApiError) {
        switch (err.code) {
          case 'INVALID_PROVIDER':
            setResetError('Provider inconnu.');
            break;
          case 'REDIS_UNAVAILABLE':
            setResetError(
              'Redis non configuré — breaker local au pod. Redémarre le pod pour reset.',
            );
            break;
          case 'REDIS_ERROR':
            setResetError('Erreur Redis : ' + err.message);
            break;
          case 'SUPERADMIN_REQUIRED':
            setResetError('Rôle SUPERADMIN requis pour reset.');
            break;
          default:
            setResetError(err.message);
        }
      } else {
        setResetError(err instanceof Error ? err.message : 'Erreur serveur');
      }
    } finally {
      setResetting(false);
    }
  }, [resetTarget, load]);

  return (
    <div className={SHELL_CLASSES.page}>
      <div className={SHELL_CLASSES.contentColumn}>
        <PaymentsSubNav current="breaker" />
        <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-[26px] font-bold tracking-tight text-[#0E1512]">
              Circuit breakers
            </h1>
            <p className="mt-1 max-w-[62ch] text-[13px] text-[#4A5550]">
              État par provider du disjoncteur de charge — garde-fou côté pods pour éviter que des
              appels charges en répétition inondent un upstream dégradé. CLOSED = sain · HALF_OPEN =
              un pod va probe · OPEN = cooldown actif, les charges rejettent 503 jusqu&apos;à la fin
              de la fenêtre.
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
          <div className="space-y-3">
            <SkeletonBlock className="h-10 w-full rounded-[12px]" />
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonBlock key={i} className="h-20 w-full rounded-[14px]" />
            ))}
          </div>
        ) : (
          <>
            {!data.redisAvailable && (
              <div className="mb-5 flex items-start gap-3 rounded-[12px] border border-[#FDE68A] bg-[#FFFBEB] p-4">
                <Database className="h-4 w-4 shrink-0 text-[#D97706]" aria-hidden />
                <div>
                  <div className="text-[13px] font-semibold text-[#92400E]">Redis indisponible</div>
                  <p className="text-[12.5px] text-[#92400E]">
                    Les variables UPSTASH_REDIS_REST_* ne sont pas configurées. Les breakers
                    fonctionnent en mode in-memory par pod — leur état n&apos;est pas observable
                    depuis ce panel. Ajoute les variables Upstash pour un breaker fleet-wide.
                  </p>
                </div>
              </div>
            )}

            <div className={`${CARD_CLASSES.elevated} p-5 lg:p-6`}>
              <div className="mb-4 flex items-center justify-between gap-4">
                <div>
                  <div className={LABEL_CLASSES.eyebrow}>Seuils</div>
                  <p className="mt-1 font-mono text-[11.5px] text-[#4A5550]">
                    failureThreshold=
                    <strong className="text-[#0E1512]">{data.thresholds.failureThreshold}</strong> ·
                    window=
                    <strong className="text-[#0E1512]">{data.thresholds.windowMs / 1000}s</strong> ·
                    cooldown=
                    <strong className="text-[#0E1512]">{data.thresholds.cooldownMs / 1000}s</strong>
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {data.providers.map((p) => {
                  const canReset = data.redisAvailable && p.state !== 'CLOSED';
                  const openedAgo = p.openedAt
                    ? formatAgoSec(Math.floor((Date.now() - new Date(p.openedAt).getTime()) / 1000))
                    : null;
                  const retryIn = p.retryAt
                    ? Math.max(0, Math.floor((new Date(p.retryAt).getTime() - Date.now()) / 1000))
                    : null;
                  return (
                    <div
                      key={p.provider}
                      className="rounded-[14px] border border-[#E3DDD2] bg-[#FAF8F4] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E3DDD2] bg-white">
                            <Zap className="h-3.5 w-3.5 text-[#4A5550]" aria-hidden />
                          </span>
                          <div>
                            <div className="text-[14px] font-bold text-[#0E1512]">
                              {PROVIDER_LABEL[p.provider]}
                            </div>
                            <code className="font-mono text-[10.5px] text-[#9AA6A0]">
                              {p.breakerName}
                            </code>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {statePill(p.state)}
                          {p.probeHeld && (
                            <span className={PILL_CLASSES.warning}>
                              <Clock className="h-3 w-3" aria-hidden />
                              Probe
                            </span>
                          )}
                          {canReset && (
                            <button
                              type="button"
                              onClick={() => openReset(p)}
                              className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#1FD67A]/40 bg-[#1FD67A]/10 px-3 py-1.5 text-[12px] font-semibold text-[#0B5D35] transition hover:bg-[#1FD67A]/20"
                            >
                              <RefreshCw className="h-3.5 w-3.5" aria-hidden />
                              Reset
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[#E3DDD2] pt-3 sm:grid-cols-4">
                        <div>
                          <div className={LABEL_CLASSES.eyebrow}>Échecs (30s)</div>
                          <div className="mt-1 font-mono tabular-nums text-[14px] font-semibold text-[#0E1512]">
                            {p.failuresInWindow} / {data.thresholds.failureThreshold}
                          </div>
                        </div>
                        <div>
                          <div className={LABEL_CLASSES.eyebrow}>Opened</div>
                          <div className="mt-1 font-mono tabular-nums text-[12.5px] text-[#0E1512]">
                            {openedAgo ? (
                              `il y a ${openedAgo}`
                            ) : (
                              <span className="text-[#9AA6A0]">—</span>
                            )}
                          </div>
                        </div>
                        <div>
                          <div className={LABEL_CLASSES.eyebrow}>Retry in</div>
                          <div className="mt-1 font-mono tabular-nums text-[12.5px] text-[#0E1512]">
                            {retryIn === null ? (
                              <span className="text-[#9AA6A0]">—</span>
                            ) : retryIn > 0 ? (
                              `${retryIn}s`
                            ) : (
                              <span className="text-[#0B5D35]">maintenant</span>
                            )}
                          </div>
                        </div>
                        <div>
                          <div className={LABEL_CLASSES.eyebrow}>Probe lock</div>
                          <div className="mt-1 font-mono text-[12.5px] text-[#0E1512]">
                            {p.probeHeld ? 'tenu' : <span className="text-[#9AA6A0]">libre</span>}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>

      {resetTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1512]/50 p-4 backdrop-blur-sm"
          onClick={closeReset}
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-modal-title"
        >
          <div
            className="w-full max-w-md rounded-[20px] border border-[#E3DDD2] bg-white p-6 shadow-[0_20px_60px_-10px_rgba(14,21,18,0.35)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <div className={LABEL_CLASSES.eyebrow}>Confirmation</div>
                <h2
                  id="reset-modal-title"
                  className="mt-1 text-[18px] font-bold tracking-tight text-[#0E1512]"
                >
                  Reset du breaker ?
                </h2>
              </div>
              <button
                type="button"
                onClick={closeReset}
                disabled={resetting}
                className="rounded-full p-1 text-[#6E7A74] transition hover:bg-[#FAF8F4] disabled:opacity-40"
                aria-label="Fermer"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <div className="mb-4 rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] p-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[13px] font-semibold text-[#0E1512]">
                    {PROVIDER_LABEL[resetTarget.provider]}
                  </div>
                  <code className="font-mono text-[10.5px] text-[#9AA6A0]">
                    {resetTarget.breakerName}
                  </code>
                </div>
                {statePill(resetTarget.state)}
              </div>
            </div>
            <div className="mb-4 flex gap-2 rounded-[12px] border border-[#FDE68A] bg-[#FFFBEB] p-3">
              <AlertCircle className="h-4 w-4 shrink-0 text-[#D97706]" aria-hidden />
              <p className="text-[12px] text-[#92400E]">
                DEL des 3 clés Redis (openedAt, failures ZSET, probe lock) fleet-wide. Le prochain
                appel charge passe en CLOSED. À faire seulement après avoir vérifié la santé de
                l&apos;upstream ou sur feu-vert d&apos;une incident resolution.
              </p>
            </div>
            {resetError && (
              <div className="mb-3 rounded-[10px] border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-[12px] text-[#DC2626]">
                {resetError}
              </div>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeReset}
                disabled={resetting}
                className={BUTTON_CLASSES.ghost}
              >
                Retour
              </button>
              <button
                type="button"
                onClick={confirmReset}
                disabled={resetting}
                className={BUTTON_CLASSES.primary}
              >
                <RefreshCw className="h-4 w-4" aria-hidden />
                {resetting ? 'Reset…' : 'Confirmer reset'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
