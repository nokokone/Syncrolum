'use client';

import React, { useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Users,
  DollarSign,
  CheckCircle2,
  SlidersHorizontal,
  ArrowUpRight,
} from 'lucide-react';
import { BUTTON_CLASSES } from '@/config/syncrolumDesignSystem';
import { ExecutiveSummaryPanel } from '@/components/brand/ExecutiveSummaryPanel';
import { PrincipalDashboardSwitcher } from '@/components/dashboard/PrincipalDashboardSwitcher';
import { WorkspaceAccount } from '@/types/accountSwitcher';

interface RecentActivityRow {
  id: string;
  accountOrLead: string;
  moduleLabel: string;
  channel: string;
  status: 'Actif' | 'Planifié' | 'Terminé';
  amountOrMetric: string;
  updatedAt: string;
}

const RECENT_ACTIVITY_ROWS: RecentActivityRow[] = [
  {
    id: 'ACT-4091',
    accountOrLead: 'Dossier Client #4091',
    moduleLabel: 'CRM & Opportunités',
    channel: 'Pipeline Standard',
    status: 'Actif',
    amountOrMetric: '1 450 000 XOF',
    updatedAt: 'Il y a 12 min',
  },
  {
    id: 'ACT-4092',
    accountOrLead: 'Campagne Lancement & Suivi',
    moduleLabel: 'Marketing & Social',
    channel: 'FB • IG • LI',
    status: 'Planifié',
    amountOrMetric: '4,8 % eng.',
    updatedAt: 'Il y a 38 min',
  },
  {
    id: 'ACT-4093',
    accountOrLead: 'Parcours Parcours & Évaluation',
    moduleLabel: 'Formations',
    channel: 'Portail Membre',
    status: 'Terminé',
    amountOrMetric: '86 % score',
    updatedAt: 'Il y a 1h',
  },
];

const FUNNEL_STAGES = [
  { stage: 'Prospects qualifiés', count: 48, valueLabel: '14 450 000 XOF', widthPct: 100 },
  { stage: 'Présentation / Démonstration', count: 31, valueLabel: '11 200 000 XOF', widthPct: 76 },
  { stage: 'Proposition envoyée', count: 19, valueLabel: '7 850 000 XOF', widthPct: 54 },
  { stage: 'Affaires conclues', count: 12, valueLabel: '5 400 000 XOF', widthPct: 38 },
];

export function IvoryDashboardOverview() {
  const [activeAccount, setActiveAccount] = useState<WorkspaceAccount | null>(null);
  const [periodFilter, setPeriodFilter] = useState<'30j' | '90j'>('30j');
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      {/* Bascule rapide & création de sous-compte en tête */}
      <PrincipalDashboardSwitcher
        onActiveAccountChange={(acc) => {
          setActiveAccount(acc);
        }}
      />

      {/* En-tête de pilotage */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-[#6E7A74]">
            {activeAccount
              ? `${activeAccount.name} • ${activeAccount.sectorLabel} • ${activeAccount.timezone}`
              : 'Espace Principal • Vue Standard Multi-Métiers • GMT+0'}
          </p>
          <h1 className="text-xl font-bold tracking-tight text-[#0E1512]">Tableau de bord</h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex bg-white p-1 rounded-[10px] border border-[#E3DDD2] text-xs">
            <button
              type="button"
              onClick={() => setPeriodFilter('30j')}
              className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                periodFilter === '30j'
                  ? 'bg-[#0E1512] text-[#1FD67A] font-semibold'
                  : 'text-[#4A5550] hover:text-[#0E1512]'
              }`}
            >
              30 derniers jours
            </button>
            <button
              type="button"
              onClick={() => setPeriodFilter('90j')}
              className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                periodFilter === '90j'
                  ? 'bg-[#0E1512] text-[#1FD67A] font-semibold'
                  : 'text-[#4A5550] hover:text-[#0E1512]'
              }`}
            >
              90 jours
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              setNotice(
                'Disposition des widgets du tableau de bord verrouillée sur le thème Ivoire.',
              )
            }
            className={`${BUTTON_CLASSES.secondary} h-9 px-3.5 text-xs`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#4A5550]" />
            <span>Personnaliser</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="px-4 py-2.5 rounded-[12px] bg-[#1FD67A]/15 border border-[#1FD67A]/40 text-xs text-[#0E1512] flex items-center justify-between">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-semibold text-[#0B5D35]"
          >
            Fermer
          </button>
        </div>
      )}

      {/* 3 Cartes KPI principales */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-[16px] border border-[#E3DDD2] p-5 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] space-y-2">
          <div className="flex items-center justify-between text-xs text-[#6E7A74]">
            <span className="font-medium">Opportunités actives</span>
            <Users className="w-4 h-4 text-[#0B5D35]" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold text-[#0E1512] tabular-nums">
              {periodFilter === '30j' ? '42' : '118'}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5D35] bg-[#1FD67A]/15 px-2 py-0.5 rounded-full">
              <TrendingUp className="w-3 h-3" />
              +12,5 %
            </span>
          </div>
          <p className="text-[11px] text-[#6E7A74]">
            Répartition équilibrée sur les pipelines actifs
          </p>
        </div>

        <div className="bg-white rounded-[16px] border border-[#E3DDD2] p-5 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] space-y-2">
          <div className="flex items-center justify-between text-xs text-[#6E7A74]">
            <span className="font-medium">Valeur du pipeline</span>
            <DollarSign className="w-4 h-4 text-[#0E1512]" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold text-[#0E1512] tabular-nums">
              {periodFilter === '30j' ? '18 450 000 XOF' : '46 900 000 XOF'}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5D35]">
              +14,2 %
            </span>
          </div>
          <p className="text-[11px] text-[#6E7A74]">Montant consolidé des affaires ouvertes</p>
        </div>

        <div className="bg-white rounded-[16px] border border-[#E3DDD2] p-5 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] space-y-2">
          <div className="flex items-center justify-between text-xs text-[#6E7A74]">
            <span className="font-medium">Taux de conversion</span>
            <CheckCircle2 className="w-4 h-4 text-[#0B5D35]" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold text-[#0E1512] tabular-nums">28,4 %</span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#4A5550]">
              <TrendingDown className="w-3 h-3 text-[#6E7A74]" />
              -0,8 pt
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-[#F4F1EA] overflow-hidden">
            <div className="h-full bg-[#1FD67A] rounded-full w-[68%]" />
          </div>
        </div>
      </div>

      {/* Entonnoir des étapes + Panneau sombre stratégique */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white rounded-[16px] border border-[#E3DDD2] p-5 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#0E1512]">Entonnoir des étapes</h2>
              <p className="text-xs text-[#6E7A74]">
                Progression des contacts et opportunités sur la période
              </p>
            </div>
            <span className="text-xs font-mono text-[#6E7A74]">Pipeline Principal</span>
          </div>

          <div className="space-y-3">
            {FUNNEL_STAGES.map((item) => (
              <div key={item.stage} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#0E1512]">
                    {item.stage} ({item.count})
                  </span>
                  <span className="font-mono font-semibold text-[#4A5550] tabular-nums">
                    {item.valueLabel}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#F4F1EA] overflow-hidden">
                  <div
                    style={{ width: `${item.widthPct}%` }}
                    className="h-full rounded-full bg-[#0E1512]"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5">
          <ExecutiveSummaryPanel
            title="Pilotage multi-métiers unifié"
            subtitle="Chaque sous-compte démarre avec un cadre standard clair. Activez les modules sectoriels uniquement lorsque le métier l'exige."
            highlights={[
              'Bascule instantanée entre comptes',
              'Isolation stricte des données par espace',
              'Campagnes email, social & automatisations',
              'Indicateurs lisibles sans surcharge visuelle',
            ]}
            primaryCtaLabel="Créer un sous-compte"
            onPrimaryAction={() =>
              setNotice(
                'Utilisez le bouton « + Créer un sous-compte » ci-dessus pour ouvrir la création.',
              )
            }
          />
        </div>
      </div>

      {/* Tableau d'activité récente */}
      <div className="bg-white rounded-[16px] border border-[#E3DDD2] overflow-hidden shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
        <div className="px-5 py-4 border-b border-[#E3DDD2] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#0E1512]">Activité récente</h2>
            <p className="text-xs text-[#6E7A74]">
              Derniers événements enregistrés dans l&apos;espace courant
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#4A5550]">
            <span>Voir tout</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF8F4] text-[#6E7A74] uppercase text-[11px] border-b border-[#E3DDD2]">
                <th className="py-3 px-5 font-semibold">Élément</th>
                <th className="py-3 px-4 font-semibold">Module</th>
                <th className="py-3 px-4 font-semibold">Canal</th>
                <th className="py-3 px-4 font-semibold">Statut</th>
                <th className="py-3 px-4 font-semibold">Indicateur</th>
                <th className="py-3 px-5 font-semibold text-right">Mise à jour</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3DDD2]/70">
              {RECENT_ACTIVITY_ROWS.map((row) => (
                <tr key={row.id} className="hover:bg-[#FAF8F4] transition-colors">
                  <td className="py-3.5 px-5 font-semibold text-[#0E1512]">{row.accountOrLead}</td>
                  <td className="py-3.5 px-4 text-[#4A5550]">{row.moduleLabel}</td>
                  <td className="py-3.5 px-4 font-mono text-[11px] text-[#4A5550]">
                    {row.channel}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#1FD67A]/15 text-[#0B5D35]">
                      {row.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-mono font-semibold text-[#0E1512] tabular-nums">
                    {row.amountOrMetric}
                  </td>
                  <td className="py-3.5 px-5 text-right text-[#6E7A74]">{row.updatedAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
