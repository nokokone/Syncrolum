'use client';

import {
  BarChart3,
  Send,
  Star,
  Layers,
  Globe,
  Settings,
  MapPin,
  Sparkles,
} from 'lucide-react';

export type ReputationTab =
  | 'overview'
  | 'requests'
  | 'reviews'
  | 'widgets'
  | 'listings'
  | 'settings'
  | 'gbp';

interface Props {
  activeTab: ReputationTab;
  onTabChange: (tab: ReputationTab) => void;
  onOpenSendModal: () => void;
  pendingReviewsCount?: number;
}

export function ReputationHeader({
  activeTab,
  onTabChange,
  onOpenSendModal,
  pendingReviewsCount = 0,
}: Props) {
  const tabs = [
    { id: 'overview', label: "Vue d'ensemble", icon: BarChart3 },
    { id: 'requests', label: 'Demandes', icon: Send },
    {
      id: 'reviews',
      label: 'Avis',
      icon: Star,
      badge: pendingReviewsCount > 0 ? String(pendingReviewsCount) : null,
    },
    { id: 'widgets', label: 'Widgets', icon: Layers },
    { id: 'listings', label: 'Annuaires', icon: Globe },
    { id: 'settings', label: 'Paramètres', icon: Settings },
    { id: 'gbp', label: 'Optimisation GBP', icon: MapPin, isNew: true },
  ];

  return (
    <div className="space-y-4">
      {/* Barre supérieure : Titre et bouton principal */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Réputation & Témoignages
            </h1>
            <span className="text-[11px] font-semibold text-teal-800 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded-full">
              Media / Reputation Storage V2
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Gérez vos demandes d'avis multi-canaux, modérez vos témoignages et boostez votre preuve sociale.
          </p>
        </div>

        {/* Bouton persistant vert/teal */}
        <button
          type="button"
          onClick={onOpenSendModal}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-xl bg-teal-600 hover:bg-teal-700 text-white shadow-sm transition-all hover:shadow hover:scale-[1.01] active:scale-[0.99] self-start sm:self-auto"
        >
          <Send className="w-4 h-4" />
          Envoyer une demande d'avis
        </button>
      </div>

      {/* Barre des 7 onglets */}
      <div className="flex overflow-x-auto scrollbar-none border-b border-slate-200 gap-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id as ReputationTab)}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-all ${
                isActive
                  ? 'border-teal-600 text-teal-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-teal-600' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
              {tab.badge && (
                <span className="w-4 h-4 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {tab.badge}
                </span>
              )}
              {tab.isNew && (
                <span className="text-[9px] font-bold uppercase tracking-wider bg-teal-100 text-teal-800 px-1.5 py-0.5 rounded-full">
                  Nouveau
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
