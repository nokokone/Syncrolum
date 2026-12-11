'use client';

import { useState } from 'react';
import {
  Star,
  Send,
  ThumbsUp,
  ThumbsDown,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  Circle,
  Sparkles,
  Building2,
  ExternalLink,
  Plus,
  Trash2,
  Calendar,
  Layers,
  ChevronRight,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';

interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  actionTab: 'overview' | 'requests' | 'reviews' | 'widgets' | 'listings' | 'settings' | 'gbp';
}

interface OverviewData {
  range: string;
  stats: {
    invitesSent: number;
    invitesGoal: number;
    invitesProgressPercent: number;
    invitesDiff: number;
    reviewsReceived: number;
    reviewsDiff: number;
    averageRating: number;
    sentimentPositive: number;
    sentimentNegative: number;
    distribution: Record<number, number>;
    channelsMap: Record<string, number>;
  };
  onboarding: {
    completedCount: number;
    totalCount: number;
    isCompleted: boolean;
    dismissed: boolean;
    steps: OnboardingStep[];
  };
  settings: {
    invitesMonthlyGoal: number;
    reviewLinkSlug: string;
    externalReviewUrl: string | null;
    emailEnabled: boolean;
    smsEnabled: boolean;
    whatsappEnabled: boolean;
    gbpConnected: boolean;
    onboardingDismissed: boolean;
  };
  competitors: Array<{
    id: string;
    name: string;
    website: string | null;
    rating: number;
    reviewCount: number;
  }>;
  organizationName: string;
}

interface Props {
  data: OverviewData | null;
  loading: boolean;
  range: string;
  onRangeChange: (r: string) => void;
  onNavigateTab: (tab: string) => void;
  onOpenSendModal: () => void;
  onOpenCompetitorModal: () => void;
  onReload: () => void;
}

export function OverviewTab({
  data,
  loading,
  range,
  onRangeChange,
  onNavigateTab,
  onOpenSendModal,
  onOpenCompetitorModal,
  onReload,
}: Props) {
  const [subTab, setSubTab] = useState<'stats' | 'competitors'>('stats');
  const [dismissing, setDismissing] = useState(false);

  async function handleDismissOnboarding() {
    setDismissing(true);
    try {
      await api('/api/syncrolum/reputation/settings', {
        method: 'PATCH',
        body: JSON.stringify({ onboardingDismissed: true }),
      });
      onReload();
    } finally {
      setDismissing(false);
    }
  }

  async function handleDeleteCompetitor(id: string) {
    if (!confirm('Supprimer ce concurrent ?')) return;
    await api(`/api/syncrolum/reputation/competitors/${id}`, { method: 'DELETE' });
    onReload();
  }

  if (loading && !data) {
    return (
      <div className="py-20 text-center space-y-3">
        <div className="w-10 h-10 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm font-medium text-slate-600">
          Chargement des indicateurs de réputation...
        </p>
      </div>
    );
  }

  if (!data) return null;

  const { stats, onboarding, competitors } = data;
  const showOnboarding = !onboarding.dismissed && !onboarding.isCompleted;

  return (
    <div className="space-y-6">
      {/* Carte d'Onboarding Démarrer (X / 6) */}
      {showOnboarding && (
        <div className="rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-50/90 via-white to-emerald-50/50 p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-teal-800 bg-teal-100 px-2.5 py-0.5 rounded-full">
                  Guide de démarrage
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  {onboarding.completedCount} sur {onboarding.totalCount} étapes complétées
                </span>
              </div>
              <h2 className="text-xl font-bold text-slate-900 mt-1">
                Configurez votre moteur de réputation en quelques minutes
              </h2>
            </div>

            <div className="flex items-center gap-3">
              {/* Jauge linéaire */}
              <div className="w-32 bg-slate-200 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-teal-600 h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.round((onboarding.completedCount / onboarding.totalCount) * 100)}%`,
                  }}
                />
              </div>

              <button
                type="button"
                onClick={() => void handleDismissOnboarding()}
                disabled={dismissing}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-white transition-colors"
              >
                Passer l'onboarding
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {onboarding.steps.map((step) => (
              <div
                key={step.id}
                onClick={() => {
                  if (step.id === 'send_invite') onOpenSendModal();
                  else onNavigateTab(step.actionTab);
                }}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                  step.completed
                    ? 'border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50'
                    : 'border-slate-200 bg-white hover:border-teal-500 hover:shadow-sm'
                }`}
              >
                <div className="mt-0.5">
                  {step.completed ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <Circle className="w-5 h-5 text-slate-300" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div
                    className={`text-xs font-bold ${
                      step.completed ? 'text-emerald-950 line-through opacity-80' : 'text-slate-900'
                    }`}
                  >
                    {step.title}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                    {step.description}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 mt-0.5" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Barre de navigation interne & sélecteur de période */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setSubTab('stats')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subTab === 'stats'
                ? 'bg-white text-teal-800 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Mes statistiques
          </button>
          <button
            type="button"
            onClick={() => setSubTab('competitors')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              subTab === 'competitors'
                ? 'bg-white text-teal-800 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Analyse concurrentielle ({competitors.length})
          </button>
        </div>

        {subTab === 'stats' && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> Période :
            </span>
            <div className="flex rounded-lg border border-slate-200 bg-white p-0.5">
              {[
                { label: '30 jours', value: '30d' },
                { label: '6 derniers mois', value: '6m' },
                { label: '12 mois', value: '1y' },
              ].map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => onRangeChange(p.value)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    range === p.value
                      ? 'bg-teal-600 text-white font-semibold'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {subTab === 'stats' ? (
        <>
          {/* 4 Cartes KPI Réelles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* KPI 1 : Objectif d'invitations */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Objectif d'invitations
                </span>
                <Send className="w-4 h-4 text-teal-600" />
              </div>
              <div className="flex items-baseline justify-between">
                <div className="text-2xl font-bold text-slate-900">
                  {stats.invitesSent}{' '}
                  <span className="text-sm font-normal text-slate-500">/ {stats.invitesGoal}</span>
                </div>
                <span className="text-xs font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-100">
                  {stats.invitesProgressPercent}%
                </span>
              </div>
              {/* Jauge */}
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden mt-3">
                <div
                  className="bg-teal-600 h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, stats.invitesProgressPercent)}%` }}
                />
              </div>
              <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-2">
                {stats.invitesDiff >= 0 ? (
                  <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <ArrowDownRight className="w-3.5 h-3.5 text-rose-600" />
                )}
                <span>
                  {stats.invitesDiff >= 0 ? `+${stats.invitesDiff}` : stats.invitesDiff} vs période
                  précédente
                </span>
              </div>
            </div>

            {/* KPI 2 : Avis reçus */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Avis reçus
                </span>
                <Layers className="w-4 h-4 text-teal-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900">{stats.reviewsReceived}</div>
              <p className="text-xs text-slate-500 mt-1">Témoignages & avis vérifiés</p>
              <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-3 pt-2 border-t border-slate-100">
                {stats.reviewsDiff >= 0 ? (
                  <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <ArrowDownRight className="w-3.5 h-3.5 text-rose-600" />
                )}
                <span>
                  {stats.reviewsDiff >= 0 ? `+${stats.reviewsDiff}` : stats.reviewsDiff} reçus
                </span>
              </div>
            </div>

            {/* KPI 3 : Sentiment Positif */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Sentiment
                </span>
                <ThumbsUp className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-emerald-700">
                    {stats.sentimentPositive}%
                  </div>
                  <span className="text-[11px] text-slate-500">Retours positifs (≥ 4★)</span>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-amber-700">{stats.sentimentNegative}%</div>
                  <span className="text-[11px] text-slate-500">Critiques (≤ 2★)</span>
                </div>
              </div>
              <div className="w-full bg-amber-100 h-2 rounded-full overflow-hidden mt-3 flex">
                <div
                  className="bg-emerald-600 h-full transition-all duration-500"
                  style={{ width: `${stats.sentimentPositive}%` }}
                />
                <div
                  className="bg-amber-500 h-full transition-all duration-500"
                  style={{ width: `${stats.sentimentNegative}%` }}
                />
              </div>
            </div>

            {/* KPI 4 : Note moyenne */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Note moyenne
                </span>
                <Star className="w-4 h-4 text-amber-500" />
              </div>
              <div className="flex items-baseline gap-2">
                <div className="text-3xl font-extrabold text-slate-900">{stats.averageRating}</div>
                <span className="text-sm text-slate-500 font-semibold">/ 5</span>
              </div>
              <div className="flex items-center gap-1 text-amber-400 mt-2">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`w-4 h-4 ${
                      s <= Math.round(stats.averageRating)
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300'
                    }`}
                  />
                ))}
              </div>
              <p className="text-[11px] text-slate-500 mt-2">Calculé sur l’ensemble des avis</p>
            </div>
          </div>

          {/* Graphique de distribution & Répartition des canaux */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Distribution des notes */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
                Répartition des avis par note
              </h3>
              <div className="space-y-3">
                {[5, 4, 3, 2, 1].map((stars) => {
                  const count = stats.distribution[stars] || 0;
                  const total = stats.reviewsReceived || 1;
                  const pct = Math.round((count / total) * 100);
                  return (
                    <div key={stars} className="flex items-center gap-3 text-xs">
                      <span className="w-8 font-semibold text-slate-700 flex items-center gap-1">
                        {stars} <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      </span>
                      <div className="flex-1 bg-slate-100 h-2.5 rounded-full overflow-hidden">
                        <div
                          className="bg-teal-600 h-full rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-12 text-right font-medium text-slate-500">
                        {count} ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Répartition des canaux d'envoi */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
                  Activité des canaux d’invitation
                </h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span className="text-slate-700">Email</span>
                      <span className="text-teal-700">{stats.channelsMap.EMAIL || 0} envoyés</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-teal-600 h-full rounded-full"
                        style={{
                          width: `${Math.min(
                            100,
                            ((stats.channelsMap.EMAIL || 0) / (stats.invitesSent || 1)) * 100,
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span className="text-slate-700">WhatsApp</span>
                      <span className="text-emerald-700">
                        {stats.channelsMap.WHATSAPP || 0} envoyés
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-emerald-600 h-full rounded-full"
                        style={{
                          width: `${Math.min(
                            100,
                            ((stats.channelsMap.WHATSAPP || 0) / (stats.invitesSent || 1)) * 100,
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span className="text-slate-700">SMS</span>
                      <span className="text-teal-700">{stats.channelsMap.SMS || 0} envoyés</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-teal-700 h-full rounded-full"
                        style={{
                          width: `${Math.min(
                            100,
                            ((stats.channelsMap.SMS || 0) / (stats.invitesSent || 1)) * 100,
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  Sollicitez plus de clients dès aujourd'hui
                </span>
                <button
                  type="button"
                  onClick={onOpenSendModal}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  Nouvelle demande
                </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        /* Sous-onglet : Analyse concurrentielle */
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Analyse de vos concurrents locaux
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Comparez vos scores de réputation face aux acteurs majeurs de votre secteur.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenCompetitorModal}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white transition-colors"
            >
              <Plus className="w-4 h-4" />
              Ajouter un concurrent
            </button>
          </div>

          {competitors.length === 0 ? (
            <div className="py-12 text-center border-2 border-dashed border-slate-200 rounded-xl space-y-2">
              <Building2 className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-medium text-slate-700">Aucun concurrent enregistré.</p>
              <p className="text-xs text-slate-500">
                Ajoutez les fiches d'entreprises concurrentes pour suivre leur positionnement.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                    <th className="py-3 px-3">Entreprise</th>
                    <th className="py-3 px-3">Site web / Fiche</th>
                    <th className="py-3 px-3">Note moyenne</th>
                    <th className="py-3 px-3">Nombre d'avis</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {/* Votre entreprise en tête */}
                  <tr className="bg-teal-50/50 font-semibold">
                    <td className="py-3 px-3 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-teal-600" />
                      {data.organizationName} (Vous)
                    </td>
                    <td className="py-3 px-3 text-slate-600">Votre compte Syncrolum</td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1 text-amber-500">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span className="font-bold text-slate-900">{stats.averageRating}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-bold text-slate-900">{stats.reviewsReceived}</td>
                    <td className="py-3 px-3 text-right">
                      <span className="text-[10px] uppercase font-bold text-teal-700 bg-teal-100 px-2 py-0.5 rounded-full">
                        Votre référence
                      </span>
                    </td>
                  </tr>

                  {competitors.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="py-3 px-3 font-medium text-slate-900">{c.name}</td>
                      <td className="py-3 px-3">
                        {c.website ? (
                          <a
                            href={c.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-teal-600 hover:underline"
                          >
                            <ExternalLink className="w-3 h-3" />
                            {c.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                          </a>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1 text-amber-500">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          <span className="font-semibold text-slate-800">{c.rating}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-700">{c.reviewCount} avis</td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => void handleDeleteCompetitor(c.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors"
                          title="Supprimer ce concurrent"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
