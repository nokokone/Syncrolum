'use client';

/* =======================================================================
   V24 — Échelle verticale des 6 paliers MLM (STARTER → DOUBLE_DIAMANT).

   Consomme /api/syncrolum/network-marketing/stats et affiche le rang
   du Leader sur une échelle visuelle :
   - Rangs atteints : badge signature green + checkmark
   - Rang actuel : badge pulsant signature green
   - Rangs non atteints : badge gris + lock

   Pour chaque palier :
   - Label (Starter, Saphir, Rubis, Émeraude, Diamant, Double Diamant)
   - BV groupe requis (en FCFA, formatés)
   - Bonus mensuel versé au palier (en FCFA)

   Barre de progression entre rang actuel et rang suivant, basée sur
   `rank.progressPercent` retourné par l'API.

   Source de vérité des paliers : identique à MlmSimulatorClient (V21).
   ======================================================================= */

import { useEffect, useState } from 'react';
import { Award, Check, Lock, TrendingUp } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { Link } from '@/i18n/navigation';
import { CardSkeleton } from '@/components/brand/IvorySkeletons';

interface RankTier {
  code: string;
  label: string;
  requiredGroupBV: number;
  monthlyBonus: number;
  bonusLabel: string;
}

const RANK_TIERS: readonly RankTier[] = [
  {
    code: 'STARTER',
    label: 'Starter',
    requiredGroupBV: 0,
    monthlyBonus: 0,
    bonusLabel: 'Pas de bonus',
  },
  {
    code: 'SAPHIR',
    label: 'Saphir',
    requiredGroupBV: 500_000,
    monthlyBonus: 15_000,
    bonusLabel: '15 000 FCFA / mois',
  },
  {
    code: 'RUBIS',
    label: 'Rubis',
    requiredGroupBV: 2_000_000,
    monthlyBonus: 50_000,
    bonusLabel: '50 000 FCFA / mois',
  },
  {
    code: 'EMERAUDE',
    label: 'Émeraude',
    requiredGroupBV: 5_000_000,
    monthlyBonus: 150_000,
    bonusLabel: '150 000 FCFA / mois',
  },
  {
    code: 'DIAMANT',
    label: 'Diamant',
    requiredGroupBV: 15_000_000,
    monthlyBonus: 500_000,
    bonusLabel: '500 000 FCFA / mois',
  },
  {
    code: 'DOUBLE_DIAMANT',
    label: 'Double Diamant',
    requiredGroupBV: 50_000_000,
    monthlyBonus: 1_500_000,
    bonusLabel: '1 500 000 FCFA / mois',
  },
] as const;

interface StatsResponse {
  ok: boolean;
  kpis?: {
    groupVolume: number;
  };
  rank?: {
    currentRank: string;
    nextRank: string;
    progressPercent: number;
    personalVolumeRequired: number;
    personalVolumeCurrent: number;
    weakLegBVRequired: number;
    weakLegBVCurrent: number;
  };
}

interface MlmRanksLadderProps {
  locale: string;
}

function formatFcfa(value: number): string {
  if (value === 0) return '—';
  return new Intl.NumberFormat('fr-FR').format(value);
}

function resolveCurrentTierIndex(currentLabel: string | undefined): number {
  if (!currentLabel) return 0;
  const idx = RANK_TIERS.findIndex((t) => t.label.toLowerCase() === currentLabel.toLowerCase());
  return idx === -1 ? 0 : idx;
}

export function MlmRanksLadder({ locale }: MlmRanksLadderProps) {
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api<StatsResponse>('/api/syncrolum/network-marketing/stats', {
          method: 'GET',
        });
        if (!cancelled) setStats(res);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 403) {
          setError('Module Marketing de réseau désactivé pour cet espace.');
        } else if (err instanceof Error) {
          setError(err.message);
        } else {
          setError("Impossible de charger l'échelle des paliers.");
        }
        toast.toast('Chargement interrompu', 'error');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [toast]);

  const currentIndex = resolveCurrentTierIndex(stats?.rank?.currentRank);
  const groupVolume = stats?.kpis?.groupVolume ?? 0;
  const progressPercent = Math.min(100, Math.max(0, stats?.rank?.progressPercent ?? 0));

  return (
    <section
      aria-label="Échelle des paliers du Marketing de réseau"
      className="rounded-[24px] border border-[#E3DDD2] bg-[#FFFFFF] p-6"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <header className="flex flex-col gap-3 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="rounded-[12px] bg-[#1FD67A]/14 p-2 text-[#0B5D35]">
            <Award className="h-5 w-5" strokeWidth={1.5} />
          </span>
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#4A5550]">
              Paliers & Rangs
            </p>
            <h2 className="text-lg font-semibold text-[#0E1512]">
              Échelle des 6 paliers Syncrolum
            </h2>
          </div>
        </div>
        <Link
          href={`/${locale}/app/network-marketing/simulator`}
          className="inline-flex items-center justify-center gap-1.5 rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] px-3 py-2 text-xs font-semibold text-[#0B5D35] transition-colors hover:border-[#1FD67A] hover:bg-[#1FD67A]/10"
        >
          <TrendingUp className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Simuler ma progression</span>
        </Link>
      </header>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-[12px] border border-[#FCA5A5] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
        >
          <strong className="font-semibold">Chargement interrompu · </strong>
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : (
        <ol className="space-y-2.5">
          {RANK_TIERS.map((tier, idx) => {
            const isAchieved = idx <= currentIndex;
            const isCurrent = idx === currentIndex;
            const isNext = idx === currentIndex + 1;

            return (
              <li
                key={tier.code}
                className={`relative flex items-start gap-4 rounded-[16px] border p-4 transition-all ${
                  isCurrent
                    ? 'border-[#1FD67A] bg-[#1FD67A]/10 shadow-[0_8px_20px_-6px_rgba(31,214,122,0.35)]'
                    : isAchieved
                      ? 'border-[#E3DDD2] bg-[#FAF8F4]'
                      : isNext
                        ? 'border-dashed border-[#1FD67A]/40 bg-[#FFFFFF]'
                        : 'border-[#E3DDD2] bg-[#FFFFFF]'
                }`}
              >
                {/* Badge palier */}
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-mono text-sm font-semibold tabular-nums ${
                    isCurrent
                      ? 'bg-[#1FD67A] text-[#0E1512]'
                      : isAchieved
                        ? 'bg-[#0E1512] text-[#F4F1EA]'
                        : 'bg-[#E3DDD2] text-[#6E7A74]'
                  }`}
                  aria-hidden="true"
                >
                  {isAchieved && !isCurrent ? (
                    <Check className="h-5 w-5" strokeWidth={2.5} />
                  ) : isCurrent ? (
                    idx + 1
                  ) : (
                    <Lock className="h-4 w-4" strokeWidth={1.5} />
                  )}
                </div>

                {/* Contenu palier */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3
                      className={`text-base font-semibold ${
                        isCurrent
                          ? 'text-[#0B5D35]'
                          : isAchieved
                            ? 'text-[#0E1512]'
                            : 'text-[#4A5550]'
                      }`}
                    >
                      {tier.label}
                    </h3>
                    {isCurrent && (
                      <span className="rounded-full bg-[#0E1512] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#F4F1EA]">
                        Rang actuel
                      </span>
                    )}
                    {isNext && !isCurrent && (
                      <span className="rounded-full border border-[#1FD67A] bg-[#1FD67A]/14 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
                        Prochain palier
                      </span>
                    )}
                  </div>

                  <div className="mt-1.5 grid gap-1 font-mono text-[11px] tabular-nums text-[#4A5550] sm:grid-cols-2">
                    <span>
                      BV groupe requis ·{' '}
                      <strong className="font-semibold text-[#0E1512]">
                        {formatFcfa(tier.requiredGroupBV)}
                      </strong>{' '}
                      FCFA
                    </span>
                    <span>
                      Bonus mensuel ·{' '}
                      <strong className="font-semibold text-[#0B5D35]">{tier.bonusLabel}</strong>
                    </span>
                  </div>

                  {/* Barre de progression sous le rang actuel */}
                  {isCurrent && idx < RANK_TIERS.length - 1 && (
                    <div className="mt-3 space-y-1.5">
                      <div className="flex items-center justify-between font-mono text-[10px] text-[#4A5550]">
                        <span>Vers {RANK_TIERS[idx + 1]?.label ?? 'palier suivant'}</span>
                        <span className="font-semibold text-[#0B5D35]">
                          {Math.round(progressPercent)} %
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[#F4F1EA]">
                        <div
                          className="h-full rounded-full bg-[#1FD67A] transition-all"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                      <p className="font-mono text-[10px] text-[#6E7A74]">
                        BV groupe actuel ·{' '}
                        <strong className="font-semibold text-[#0E1512]">
                          {formatFcfa(groupVolume)}
                        </strong>{' '}
                        FCFA
                      </p>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
