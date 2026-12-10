'use client';

/* =======================================================================
   V21 — Simulateur IA du Marketing de Réseau.

   4 curseurs/inputs réactifs :
   - Filleuls directs recrutés (N1, 1-20)
   - Taux de duplication par niveau (0-100 %, chaque filleul recrute à son
     tour ce % de son objectif)
   - Panier / pack moyen (10 000 à 500 000 FCFA, step 5 000)
   - Profondeur de niveaux calculée (1-7)

   Calcul 100 % client-side (JetBrains Mono tabular-nums) :
   - Downline cumulée = somme géométrique (N1 + N1 × r + N1 × r² + …)
   - BV mensuelle = downline cumulée × panier × taux de commission moyen
   - Revenu mensuel estimé (après taux de commission moyen 15 %)
   - Revenu annuel projeté (× 12)
   - Palier de rang atteint (Saphir → Double Diamant basé sur BV groupe)

   Pas de persistance pour V21 : pure projection. Un bouton "Partager"
   copie un résumé WhatsApp dans le presse-papier.
   ======================================================================= */

import { useMemo, useState } from 'react';
import {
  BarChart3,
  Calculator,
  Copy,
  MessageCircle,
  TrendingUp,
  Trophy,
  Users,
  Wallet,
} from 'lucide-react';

interface MlmSimulatorClientProps {
  userName: string;
  orgName: string;
}

function formatFcfa(value: number): string {
  return new Intl.NumberFormat('fr-FR').format(Math.round(value));
}

type RankTier = {
  code: string;
  label: string;
  requiredGroupBV: number;
  monthlyBonus: number;
};

const RANK_TIERS: readonly RankTier[] = [
  { code: 'STARTER', label: 'Starter', requiredGroupBV: 0, monthlyBonus: 0 },
  { code: 'SAPHIR', label: 'Saphir', requiredGroupBV: 500_000, monthlyBonus: 15_000 },
  { code: 'RUBIS', label: 'Rubis', requiredGroupBV: 2_000_000, monthlyBonus: 50_000 },
  { code: 'EMERAUDE', label: 'Émeraude', requiredGroupBV: 5_000_000, monthlyBonus: 150_000 },
  { code: 'DIAMANT', label: 'Diamant', requiredGroupBV: 15_000_000, monthlyBonus: 500_000 },
  {
    code: 'DOUBLE_DIAMANT',
    label: 'Double Diamant',
    requiredGroupBV: 50_000_000,
    monthlyBonus: 1_500_000,
  },
];

export function MlmSimulatorClient({ userName, orgName }: MlmSimulatorClientProps) {
  // Inputs — réactifs
  const [directRecruits, setDirectRecruits] = useState(5);
  const [duplicationRate, setDuplicationRate] = useState(40); // %
  const [averagePackFcfa, setAveragePackFcfa] = useState(75_000);
  const [depth, setDepth] = useState(5);
  const [copied, setCopied] = useState(false);

  // Dérivés mémoïsés : recalcul instantané à chaque changement d'input.
  const projection = useMemo(() => {
    const r = duplicationRate / 100;
    const levelCounts: number[] = [];
    let cumulative = 0;
    let current = directRecruits;
    for (let lvl = 1; lvl <= depth; lvl += 1) {
      // Chaque niveau duplique à hauteur de r × le nombre total recruté au
      // niveau précédent. Modèle simplifié compatible avec les plans de
      // compensation Binaire / Unilevel les plus répandus.
      levelCounts.push(Math.round(current));
      cumulative += current;
      current = current * r;
    }

    const groupBV = cumulative * averagePackFcfa;
    const commissionRateAvg = 0.15; // 15 % moyen pondéré (direct 20 %, L2-5 10-12 %)
    const monthlyRevenueFcfa = groupBV * commissionRateAvg;
    const annualRevenueFcfa = monthlyRevenueFcfa * 12;

    const currentRankIndex = RANK_TIERS.reduce(
      (acc, tier, i) => (groupBV >= tier.requiredGroupBV ? i : acc),
      0,
    );
    const currentRank = RANK_TIERS[currentRankIndex] ?? RANK_TIERS[0]!;
    const nextRank = RANK_TIERS[currentRankIndex + 1] ?? null;
    const progressToNext = nextRank
      ? Math.min(
          100,
          Math.round(
            ((groupBV - currentRank.requiredGroupBV) /
              (nextRank.requiredGroupBV - currentRank.requiredGroupBV)) *
              100,
          ),
        )
      : 100;

    return {
      levelCounts,
      cumulative: Math.round(cumulative),
      groupBV,
      monthlyRevenueFcfa,
      annualRevenueFcfa,
      currentRank,
      nextRank,
      progressToNext,
      totalBonus: currentRank.monthlyBonus,
    };
  }, [directRecruits, duplicationRate, averagePackFcfa, depth]);

  const summaryWhatsApp = useMemo(() => {
    return (
      `📊 Projection Syncrolum — ${userName} · ${orgName}\n\n` +
      `Avec *${directRecruits} filleuls directs* dupliquant à *${duplicationRate} %* sur *${depth} niveaux* (panier ${formatFcfa(averagePackFcfa)} FCFA) :\n\n` +
      `→ Downline cumulée : *${formatFcfa(projection.cumulative)} partenaires*\n` +
      `→ Volume Groupe (BV) : *${formatFcfa(projection.groupBV)} FCFA / mois*\n` +
      `→ Commissions estimées : *${formatFcfa(projection.monthlyRevenueFcfa)} FCFA / mois*\n` +
      `→ Projection annuelle : *${formatFcfa(projection.annualRevenueFcfa)} FCFA*\n` +
      `→ Palier atteint : *${projection.currentRank.label}*` +
      (projection.nextRank
        ? ` (${projection.progressToNext} % vers ${projection.nextRank.label})`
        : ' (palier maximal atteint 🏆)') +
      `\n\n🔗 Lance ta projection : https://app.syncrolum.com/app/network-marketing/simulator`
    );
  }, [userName, orgName, directRecruits, duplicationRate, averagePackFcfa, depth, projection]);

  const handleCopySummary = () => {
    navigator.clipboard.writeText(summaryWhatsApp);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleShareWhatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(summaryWhatsApp)}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512]">
      <div className="mx-auto w-full max-w-[1400px] space-y-6 px-6 py-8 lg:px-10">
        {/* Header */}
        <section
          className="rounded-[24px] border border-[#E3DDD2] bg-[#FFFFFF] p-7"
          style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
        >
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#1FD67A]/14 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
              Marketing de réseau · Simulateur de revenus
            </span>
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#0E1512]">
            Projetez vos revenus & paliers de rang en temps réel
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#4A5550]">
            Déplacez les curseurs pour tester un scénario de duplication. Les volumes BV, les
            commissions et le palier de rang se recalculent instantanément en base des règles du
            plan de compensation Syncrolum.
          </p>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Colonne inputs (1/3) */}
          <section
            aria-label="Paramètres de projection"
            className="space-y-5 rounded-[24px] border border-[#E3DDD2] bg-[#FFFFFF] p-6 lg:col-span-1"
            style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
          >
            <div className="flex items-center gap-2">
              <span className="rounded-[12px] bg-[#1FD67A]/14 p-2 text-[#0B5D35]">
                <Calculator className="h-5 w-5" strokeWidth={1.5} />
              </span>
              <h2 className="text-base font-semibold text-[#0E1512]">Paramètres</h2>
            </div>

            <SliderField
              icon={Users}
              label="Filleuls directs recrutés"
              value={directRecruits}
              min={1}
              max={20}
              step={1}
              unit="filleuls"
              onChange={setDirectRecruits}
            />
            <SliderField
              icon={TrendingUp}
              label="Taux de duplication par niveau"
              value={duplicationRate}
              min={10}
              max={100}
              step={5}
              unit="%"
              onChange={setDuplicationRate}
            />
            <SliderField
              icon={Wallet}
              label="Panier moyen par partenaire"
              value={averagePackFcfa}
              min={10_000}
              max={500_000}
              step={5_000}
              unit="FCFA"
              formatValue={formatFcfa}
              onChange={setAveragePackFcfa}
            />
            <SliderField
              icon={BarChart3}
              label="Profondeur de niveaux"
              value={depth}
              min={1}
              max={7}
              step={1}
              unit="niveaux"
              onChange={setDepth}
            />
          </section>

          {/* Colonne résultats (2/3) */}
          <div className="space-y-5 lg:col-span-2">
            {/* 4 KPI cards */}
            <section
              aria-label="Résultats de projection"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2"
            >
              <KpiResultCard
                label="Downline cumulée"
                value={formatFcfa(projection.cumulative)}
                unit="partenaires"
                helper={projection.levelCounts
                  .map((n, i) => `N${i + 1}: ${formatFcfa(n)}`)
                  .join(' · ')}
                icon={Users}
              />
              <KpiResultCard
                label="Volume Groupe (BV)"
                value={formatFcfa(projection.groupBV)}
                unit="FCFA / mois"
                helper={`Base : ${formatFcfa(averagePackFcfa)} FCFA × ${formatFcfa(projection.cumulative)} partenaires`}
                icon={BarChart3}
              />
              <KpiResultCard
                label="Commissions estimées"
                value={formatFcfa(projection.monthlyRevenueFcfa)}
                unit="FCFA / mois"
                helper="Taux de commission moyen pondéré 15 %"
                icon={Wallet}
                highlight
              />
              <KpiResultCard
                label="Projection annuelle"
                value={formatFcfa(projection.annualRevenueFcfa)}
                unit="FCFA / an"
                helper={`+ Bonus palier ${projection.currentRank.label} : ${formatFcfa(projection.totalBonus * 12)} FCFA`}
                icon={TrendingUp}
              />
            </section>

            {/* Rank panel — dark strategic */}
            <section
              aria-label="Palier de rang atteint"
              className="panel-strategic rounded-[24px] border border-[#1F2B26] bg-[#0E1512] p-6 text-[#F4F1EA]"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="rounded-[12px] bg-[#1FD67A]/14 p-2 text-[#1FD67A]">
                    <Trophy className="h-5 w-5" strokeWidth={1.5} />
                  </span>
                  <div>
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#9AA6A0]">
                      Palier atteint
                    </p>
                    <h3 className="text-xl font-semibold text-[#F4F1EA]">
                      {projection.currentRank.label}
                    </h3>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#9AA6A0]">
                    Bonus palier mensuel
                  </p>
                  <p className="font-mono text-2xl font-semibold tabular-nums text-[#1FD67A]">
                    {formatFcfa(projection.totalBonus)} FCFA
                  </p>
                </div>
              </div>

              {projection.nextRank ? (
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between font-mono text-[11px] text-[#9AA6A0]">
                    <span>
                      Vers {projection.nextRank.label} ·{' '}
                      {formatFcfa(projection.nextRank.requiredGroupBV)} BV requis
                    </span>
                    <span className="tabular-nums text-[#F4F1EA]">
                      {projection.progressToNext} %
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#1F2B26]">
                    <div
                      className="h-full rounded-full bg-[#1FD67A] transition-all"
                      style={{ width: `${projection.progressToNext}%` }}
                    />
                  </div>
                </div>
              ) : (
                <p className="mt-4 font-mono text-[11px] text-[#1FD67A]">
                  🏆 Palier maximal atteint — Hall of Fame Syncrolum
                </p>
              )}
            </section>

            {/* Actions share */}
            <section className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleCopySummary}
                className="flex cursor-pointer items-center gap-2 rounded-[12px] border border-[#E3DDD2] bg-[#FFFFFF] px-5 py-3 text-xs font-semibold text-[#4A5550] transition-colors hover:border-[#1FD67A] hover:bg-[#1FD67A]/10 hover:text-[#0B5D35]"
              >
                <Copy className="h-4 w-4" strokeWidth={1.5} />
                <span>{copied ? 'Copié dans le presse-papier' : 'Copier le résumé'}</span>
              </button>
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="flex cursor-pointer items-center gap-2 rounded-[12px] bg-[#1FD67A] px-5 py-3 text-xs font-semibold text-[#0E1512] shadow-[0_8px_20px_-6px_rgba(31,214,122,0.55)] transition-colors hover:bg-[#19BE6B]"
              >
                <MessageCircle className="h-4 w-4" strokeWidth={1.5} />
                <span>Partager sur WhatsApp</span>
              </button>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── helpers ─────────────────────────────────────────────────────────── */

function SliderField({
  icon: Icon,
  label,
  value,
  min,
  max,
  step,
  unit,
  formatValue,
  onChange,
}: {
  icon: typeof Users;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  formatValue?: (n: number) => string;
  onChange: (n: number) => void;
}) {
  const displayValue = formatValue ? formatValue(value) : value;
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#4A5550]">
          <Icon className="h-3.5 w-3.5 text-[#0B5D35]" strokeWidth={1.5} />
          {label}
        </label>
        <span className="font-mono text-sm font-semibold tabular-nums text-[#0E1512]">
          {displayValue} <span className="text-[10px] text-[#6E7A74]">{unit}</span>
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="syncrolum-range w-full"
        aria-label={label}
      />
      <style jsx>{`
        .syncrolum-range {
          -webkit-appearance: none;
          appearance: none;
          height: 6px;
          border-radius: 9999px;
          background: linear-gradient(
            to right,
            #1fd67a 0%,
            #1fd67a ${((value - min) / (max - min)) * 100}%,
            #e3ddd2 ${((value - min) / (max - min)) * 100}%,
            #e3ddd2 100%
          );
          outline: none;
          cursor: pointer;
        }
        .syncrolum-range::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 18px;
          height: 18px;
          border-radius: 9999px;
          background: #0e1512;
          border: 3px solid #1fd67a;
          cursor: pointer;
          box-shadow: 0 2px 8px -2px rgba(14, 21, 18, 0.2);
        }
        .syncrolum-range::-moz-range-thumb {
          width: 18px;
          height: 18px;
          border-radius: 9999px;
          background: #0e1512;
          border: 3px solid #1fd67a;
          cursor: pointer;
          box-shadow: 0 2px 8px -2px rgba(14, 21, 18, 0.2);
        }
      `}</style>
    </div>
  );
}

function KpiResultCard({
  label,
  value,
  unit,
  helper,
  icon: Icon,
  highlight,
}: {
  label: string;
  value: string;
  unit: string;
  helper?: string;
  icon: typeof Users;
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
      {helper && <p className="font-mono text-[11px] leading-relaxed text-[#6E7A74]">{helper}</p>}
    </article>
  );
}
