'use client';

import React, { useState } from 'react';
import {
  Phone,
  BarChart3,
  FileCheck2,
  ShieldCheck,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { ManageNumbersTab } from './ManageNumbersTab';
import { UsageSummaryTab } from './UsageSummaryTab';
import { RegulatoryBundlesTab } from './RegulatoryBundlesTab';
import { TrustCenterTab } from './TrustCenterTab';
import { AdvancedSettingsTab } from './AdvancedSettingsTab';

export type MainTabType = 'MANAGE' | 'USAGE' | 'REGULATORY' | 'TRUST' | 'ADVANCED';

export function PhoneNumbersClient() {
  const [activeTab, setActiveTab] = useState<MainTabType>('MANAGE');

  return (
    <div className="space-y-6">
      {/* Page Title & Navigation Tabs */}
      <div className="border-b border-slate-200">
        <div className="flex flex-wrap items-center gap-1 sm:gap-2">
          {/* Tab 1 : Gérer les numéros */}
          <button
            type="button"
            onClick={() => setActiveTab('MANAGE')}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-bold transition-colors ${
              activeTab === 'MANAGE'
                ? 'border-teal-600 text-teal-700'
                : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'
            }`}
          >
            <Phone className="h-4 w-4" />
            <span>Gérer les numéros</span>
          </button>

          {/* Tab 2 : Résumé d'utilisation */}
          <button
            type="button"
            onClick={() => setActiveTab('USAGE')}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-bold transition-colors ${
              activeTab === 'USAGE'
                ? 'border-teal-600 text-teal-700'
                : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            <span>Résumé d’utilisation</span>
          </button>

          {/* Tab 3 : Dossiers réglementaires / Adresses */}
          <button
            type="button"
            onClick={() => setActiveTab('REGULATORY')}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-bold transition-colors ${
              activeTab === 'REGULATORY'
                ? 'border-teal-600 text-teal-700'
                : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'
            }`}
          >
            <FileCheck2 className="h-4 w-4" />
            <span>Dossiers réglementaires / Adresses</span>
          </button>

          {/* Tab 4 : Centre de confiance */}
          <button
            type="button"
            onClick={() => setActiveTab('TRUST')}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-bold transition-colors ${
              activeTab === 'TRUST'
                ? 'border-teal-600 text-teal-700'
                : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Centre de confiance</span>
            <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-700 border border-teal-200">
              Nouveau
            </span>
          </button>

          {/* Tab 5 : Paramètres avancés */}
          <button
            type="button"
            onClick={() => setActiveTab('ADVANCED')}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-bold transition-colors ${
              activeTab === 'ADVANCED'
                ? 'border-teal-600 text-teal-700'
                : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'
            }`}
          >
            <Sliders className="h-4 w-4" />
            <span>Paramètres avancés</span>
          </button>
        </div>
      </div>

      {/* Tab Panels */}
      <div className="pt-1">
        {activeTab === 'MANAGE' && <ManageNumbersTab />}
        {activeTab === 'USAGE' && <UsageSummaryTab />}
        {activeTab === 'REGULATORY' && <RegulatoryBundlesTab />}
        {activeTab === 'TRUST' && <TrustCenterTab />}
        {activeTab === 'ADVANCED' && <AdvancedSettingsTab />}
      </div>
    </div>
  );
}
