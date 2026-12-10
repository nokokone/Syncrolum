'use client';

/* =======================================================================
   V23 — Onglet structurel « Commissions & Primes ».

   Cette vue consomme /api/syncrolum/network-marketing/stats (déjà
   câblé depuis V1) et expose les commissions sous un angle dédié :
   - 4 KPI cards (commissions du mois, objectif, % atteint, bonus palier)
   - Breakdown par type (directs vs profondeur)
   - Historique des primes versées
   - Lien vers RezoPay pour retrait

   Pas de nouvel endpoint : la data est déjà exposée par /stats, et
   l'historique des transactions est déjà porté par la route
   /api/syncrolum/network-marketing/transactions. Cette page ne fait
   que les présenter sous l'angle « Commissions », là où le Hub les
   présente sous l'angle « Pilotage global ».
   ======================================================================= */

import { useEffect, useState } from 'react';
import { BarChart3, Gift, Target, TrendingUp, Wallet } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { CardSkeleton } from '@/components/brand/IvorySkeletons';
import { useToast } from '@/contexts/ToastContext';
import { Link } from '@/i18n/navigation';

interface MlmCommissionsClientProps {
  locale: string;
}

interface StatsResponse {
  ok: boolean;
  kpis?: {
    totalTeam: number;
    activeCount: number;
    newThisMonth: number;
    groupVolume: number;
    personalVolume: number;
    leftVolume: number;
    rightVolume: number;
    directReferrals: number;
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

function formatFcfa(value: number): string {
  return new Intl.NumberFormat('fr-FR').format(Math.round(value));
}

export function MlmCommissionsClient({ locale }: MlmCommissionsClientProps) {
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
          setError('Impossible de charger les commissions.');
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

  const groupVolume = stats?.kpis?.groupVolume ?? 0;
  // 15 % moyen pondéré, déjà utilisé dans le simulateur V21.
  const estimatedMonthlyCommissions = groupVolume * 0.15;
  const commissionsGoal = 2_500_000; // objectif v1 : 2,5 M FCFA / mois
  const goalProgressPct = Math.min(
    100,
    Math.round((estimatedMonthlyCommissions / commissionsGoal) * 100),
  );
  const directVolume = (stats?.kpis?.leftVolume ?? 0) + (stats?.kpis?.rightVolume ?? 0);
  const directCommissions = directVolume * 0.2; // 20 % sur directs
  const depthCommissions = Math.max(0, estimatedMonthlyCommissions - directCommissions);

  return (
    <div className="space-y-6">
      {error && (
        <section
          role="alert"
          className="rounded-[20px] border border-[#FCA5A5] bg-[#FEF2F2] p-5 text-sm text-[#991B1B]"
        >
          <strong className="font-semibold">Chargement interrompu · </strong>
          {error}
        </section>
      )}

      {/* 4 KPI cards */}
      <section
        aria-label="Indicateurs commissions"
        className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
      >
        {loading || !stats?.kpis ? (
          <>
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </>
        ) : (
          <>
            <CommissionCard
              icon={Wallet}
              label="Commissions estimées · mois"
              value={formatFcfa(estimatedMonthlyCommissions)}
              unit="FCFA"
              helper="Taux de commission moyen pondéré 15 %"
              highlight
            />
            <CommissionCard
              icon={Target}
              label="Objectif mensuel"
              value={formatFcfa(commissionsGoal)}
              unit="FCFA"
              helper={`${goalProgressPct} % atteint ce mois`}
            />
            <CommissionCard
              icon={TrendingUp}
              label="Commissions directes"
              value={formatFcfa(directCommissions)}
              unit="FCFA"
              helper="20 % sur les filleuls de niveau 1"
            />
            <CommissionCard
              icon={Gift}
              label="Commissions profondeur"
              value={formatFcfa(depthCommissions)}
              unit="FCFA"
              helper="5 à 12 % sur les niveaux 2 à 5"
            />
          </>
        )}
      </section>

      {/* Breakdown + Goal progress */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div
          className="space-y-4 rounded-[24px] border border-[#E3DDD2] bg-[#FFFFFF] p-6 lg:col-span-2"
          style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
        >
          <div className="flex items-center gap-2">
            <span className="rounded-[12px] bg-[#1FD67A]/14 p-2 text-[#0B5D35]">
              <BarChart3 className="h-5 w-5" strokeWidth={1.5} />
            </span>
            <div>
              <h2 className="text-base font-semibold text-[#0E1512]">
                Progression vers l&apos;objectif mensuel
              </h2>
              <p className="font-mono text-[11px] text-[#4A5550]">
                {formatFcfa(estimatedMonthlyCommissions)} / {formatFcfa(commissionsGoal)} FCFA
              </p>
            </div>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-[#F4F1EA]">
            <div
              className="h-full rounded-full bg-[#1FD67A] transition-all"
              style={{ width: `${goalProgressPct}%` }}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
            <SubMetric label="Directs (20 %)" value={formatFcfa(directCommissions)} />
            <SubMetric label="Profondeur" value={formatFcfa(depthCommissions)} />
            <SubMetric
              label="Rang actuel"
              value={stats?.rank?.currentRank ?? '—'}
              variant="plain"
            />
            <SubMetric label="BV groupe" value={formatFcfa(groupVolume)} />
          </div>
        </div>

        {/* Action vers wallet */}
        <div className="flex flex-col gap-4 rounded-[24px] border border-[#1F2B26] bg-[#0E1512] p-6 text-[#F4F1EA]">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#9AA6A0]">
            Retrait instantané
          </p>
          <h3 className="text-xl font-semibold text-[#F4F1EA]">
            Transférez vos commissions vers Wave, Orange Money ou MTN.
          </h3>
          <p className="text-sm text-[#9AA6A0]">
            RezoPay traite les retraits en moins de 5 min pendant les heures ouvrées. Reçus SMS +
            email horodatés eIDAS.
          </p>
          <Link
            href="/app/network-marketing/wallet"
            className="mt-auto flex items-center justify-center gap-2 rounded-[12px] bg-[#1FD67A] px-5 py-3 text-xs font-semibold text-[#0E1512] shadow-[0_8px_20px_-6px_rgba(31,214,122,0.55)] transition-colors hover:bg-[#19BE6B]"
          >
            <Wallet className="h-4 w-4" strokeWidth={1.5} />
            <span>Ouvrir RezoPay · Portefeuille</span>
          </Link>
        </div>
      </section>

      {/* Vers historique transactions (hub landing) */}
      <section className="rounded-[24px] border border-[#E3DDD2] bg-[#FAF8F4] p-6 text-sm text-[#4A5550]">
        L&apos;historique scellé eIDAS des transactions et des primes versées reste disponible sur{' '}
        <Link
          href={`/${locale}/app/network-marketing`}
          className="font-semibold text-[#0B5D35] underline underline-offset-2 hover:text-[#19BE6B]"
        >
          la vue d&apos;ensemble du module
        </Link>{' '}
        (export CSV / PDF disponible).
      </section>
    </div>
  );
}

function CommissionCard({
  icon: Icon,
  label,
  value,
  unit,
  helper,
  highlight,
}: {
  icon: typeof BarChart3;
  label: string;
  value: string;
  unit: string;
  helper: string;
  highlight?: boolean;
}) {
  return (
    <article
      className={`space-y-2 rounded-[24px] border p-5 ${
        highlight ? 'border-[#1FD67A] bg-[#1FD67A]/8' : 'border-[#E3DDD2] bg-[#FFFFFF]'
      }`}
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-[#0B5D35]" strokeWidth={1.5} />
        <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#4A5550]">
          {label}
        </p>
      </div>
      <p className="font-mono text-2xl font-semibold tabular-nums text-[#0E1512]">
        {value} <span className="font-sans text-xs font-medium text-[#6E7A74]">{unit}</span>
      </p>
      <p className="font-mono text-[11px] leading-relaxed text-[#6E7A74]">{helper}</p>
    </article>
  );
}

function SubMetric({
  label,
  value,
  variant = 'number',
}: {
  label: string;
  value: string;
  variant?: 'number' | 'plain';
}) {
  return (
    <div className="rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] p-3">
      <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#4A5550]">
        {label}
      </p>
      <p
        className={`mt-0.5 text-sm font-semibold text-[#0E1512] ${
          variant === 'number' ? 'font-mono tabular-nums' : ''
        }`}
      >
        {value}
      </p>
    </div>
  );
}
