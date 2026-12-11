'use client';

import React from 'react';
import { Download, Calendar } from 'lucide-react';

export type ReportTab =
  | 'overview'
  | 'google-ads'
  | 'facebook-ads'
  | 'attribution'
  | 'calls'
  | 'agents'
  | 'appointments';

interface ReportsHeaderProps {
  activeTab: ReportTab;
  onTabChange: (tab: ReportTab) => void;
  datePreset: '7d' | '30d' | '90d' | '1y' | 'custom';
  onDatePresetChange: (preset: '7d' | '30d' | '90d' | '1y' | 'custom') => void;
  startDate: string;
  endDate: string;
  onStartDateChange: (d: string) => void;
  onEndDateChange: (d: string) => void;
  onExportCsv: () => void;
  isExporting?: boolean;
}

export function ReportsHeader({
  activeTab,
  onTabChange,
  datePreset,
  onDatePresetChange,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  onExportCsv,
  isExporting = false,
}: ReportsHeaderProps) {
  const tabs: { key: ReportTab; label: string }[] = [
    { key: 'overview', label: "Vue d'ensemble" },
    { key: 'google-ads', label: 'Google Ads' },
    { key: 'facebook-ads', label: 'Facebook Ads' },
    { key: 'attribution', label: "Rapport d'attribution" },
    { key: 'calls', label: "Rapport d'appels" },
    { key: 'agents', label: 'Rapport des agents' },
    { key: 'appointments', label: 'Rapport des rendez-vous' },
  ];

  return (
    <div className="border-b border-slate-200 bg-white">
      <div className="px-6 pt-6 pb-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Rapports & Statistiques
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Analysez la performance globale, vos publicités, vos conversions et votre équipe.
            </p>
          </div>

          {/* Date range picker & Export button */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs font-medium text-slate-700">
              <button
                type="button"
                onClick={() => onDatePresetChange('7d')}
                className={`rounded px-2.5 py-1 transition-colors ${
                  datePreset === '7d'
                    ? 'bg-white font-semibold text-teal-700 shadow-sm'
                    : 'hover:text-slate-900'
                }`}
              >
                7 jours
              </button>
              <button
                type="button"
                onClick={() => onDatePresetChange('30d')}
                className={`rounded px-2.5 py-1 transition-colors ${
                  datePreset === '30d'
                    ? 'bg-white font-semibold text-teal-700 shadow-sm'
                    : 'hover:text-slate-900'
                }`}
              >
                30 jours
              </button>
              <button
                type="button"
                onClick={() => onDatePresetChange('90d')}
                className={`rounded px-2.5 py-1 transition-colors ${
                  datePreset === '90d'
                    ? 'bg-white font-semibold text-teal-700 shadow-sm'
                    : 'hover:text-slate-900'
                }`}
              >
                90 jours
              </button>
              <button
                type="button"
                onClick={() => onDatePresetChange('1y')}
                className={`rounded px-2.5 py-1 transition-colors ${
                  datePreset === '1y'
                    ? 'bg-white font-semibold text-teal-700 shadow-sm'
                    : 'hover:text-slate-900'
                }`}
              >
                Cette année
              </button>
            </div>

            {/* Custom inputs */}
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  onStartDateChange(e.target.value);
                  onDatePresetChange('custom');
                }}
                className="bg-transparent text-xs text-slate-700 focus:outline-none"
              />
              <span className="text-slate-300">→</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  onEndDateChange(e.target.value);
                  onDatePresetChange('custom');
                }}
                className="bg-transparent text-xs text-slate-700 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={onExportCsv}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-600 bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-700 transition hover:bg-teal-100 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              {isExporting ? 'Export...' : 'Exporter CSV'}
            </button>
          </div>
        </div>

        {/* 7 Tabs nav */}
        <div className="mt-6 flex space-x-1 overflow-x-auto pb-1 scrollbar-none">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onTabChange(tab.key)}
                className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
