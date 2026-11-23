'use client';

import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  MousePointerClick,
  CheckCircle2,
  DollarSign,
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  ExternalLink,
  Plus,
} from 'lucide-react';

interface AdsTabProps {
  provider: 'GOOGLE_ADS' | 'FACEBOOK_ADS';
  data: any;
  loading?: boolean;
  onConnectClick: () => void;
  onToggleSample: (enable: boolean) => void;
  isSampleActive: boolean;
}

export function AdsTab({
  provider,
  data,
  loading = false,
  onConnectClick,
  onToggleSample,
  isSampleActive,
}: AdsTabProps) {
  const providerLabel = provider === 'GOOGLE_ADS' ? 'Google Ads' : 'Facebook Ads';

  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<string>('cost');
  const [sortAsc, setSortAsc] = useState(false);
  const [showColumnPicker, setShowColumnPicker] = useState(false);

  // Columns visibility state
  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>({
    campaignName: true,
    status: true,
    impressions: true,
    clicks: true,
    ctr: true,
    cpc: true,
    conversions: true,
    sales: true,
    cost: true,
    revenue: true,
    roiPercent: true,
    cps: true,
  });

  const columnsList: { key: string; label: string }[] = [
    { key: 'campaignName', label: 'Campagne' },
    { key: 'status', label: 'Statut' },
    { key: 'impressions', label: 'Impressions' },
    { key: 'clicks', label: 'Clics' },
    { key: 'ctr', label: 'CTR %' },
    { key: 'cpc', label: 'CPC' },
    { key: 'conversions', label: 'Conversions' },
    { key: 'sales', label: 'Ventes' },
    { key: 'cost', label: 'Coût' },
    { key: 'revenue', label: 'Revenu' },
    { key: 'roiPercent', label: 'ROI %' },
    { key: 'cps', label: 'CPS' },
  ];

  const totals = data?.totals || {
    impressions: 0,
    clicks: 0,
    conversions: 0,
    sales: 0,
    clientSpends: 0,
    averageCpc: 0,
    costPerConversion: 0,
    roiPercent: 0,
    ctrPercent: 0,
    currency: 'XOF',
  };

  const dailySeries = data?.dailySeries || [];
  const rawCampaigns = data?.campaigns || [];
  const isConnected = Boolean(data?.isConnected);

  // Filter & sort campaigns
  const filteredCampaigns = useMemo(() => {
    let list = [...rawCampaigns];
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter((c: any) =>
        c.campaignName.toLowerCase().includes(q) || c.status.toLowerCase().includes(q)
      );
    }
    list.sort((a: any, b: any) => {
      const vA = a[sortField] ?? 0;
      const vB = b[sortField] ?? 0;
      if (typeof vA === 'string') {
        return sortAsc ? vA.localeCompare(vB) : vB.localeCompare(vA);
      }
      return sortAsc ? vA - vB : vB - vA;
    });
    return list;
  }, [rawCampaigns, searchTerm, sortField, sortAsc]);

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  // Helper for simple SVG sparkline / area chart
  const renderAreaChart = (key: 'impressions' | 'clicks' | 'conversions', colorClass: string) => {
    if (dailySeries.length < 2) {
      return (
        <div className="flex h-16 items-center justify-center text-xs text-slate-400">
          En attente de données journalières
        </div>
      );
    }
    const values = dailySeries.map((d: any) => d[key] || 0);
    const max = Math.max(1, ...values);
    const points = values
      .map((val: number, idx: number) => {
        const x = (idx / (values.length - 1)) * 100;
        const y = 100 - (val / max) * 80; // keep bottom room
        return `${x},${y}`;
      })
      .join(' ');

    const fillPoints = `0,100 ${points} 100,100`;

    return (
      <div className="h-16 w-full pt-2">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full overflow-visible">
          <polygon points={fillPoints} className="fill-teal-500/10" />
          <polyline
            points={points}
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={colorClass}
          />
        </svg>
      </div>
    );
  };

  return (
    <div className="space-y-6 p-6">
      {/* Connection Banner if not connected */}
      {!isConnected && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-teal-200 bg-teal-50/50 p-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-600 text-white font-bold text-sm shadow-xs">
              {provider === 'GOOGLE_ADS' ? 'G' : 'f'}
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Connectez votre compte {providerLabel}
              </h3>
              <p className="text-xs text-slate-500">
                Synchronisez automatiquement vos dépenses, clics, conversions et calcul de ROI en temps réel.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isSampleActive}
                onChange={(e) => onToggleSample(e.target.checked)}
                className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              Aperçu avec données d'exemple
            </label>
            <button
              type="button"
              onClick={onConnectClick}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-700"
            >
              <Plus className="h-3.5 w-3.5" /> Connecter mon compte
            </button>
          </div>
        </div>
      )}

      {/* 3 Main Metric Area Chart Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {/* Impressions */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Impressions</p>
            <span className="rounded-md bg-teal-50 p-1.5 text-teal-700">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {totals.impressions.toLocaleString('fr-FR')}
          </p>
          <p className="text-xs text-slate-500">CTR moyen : {totals.ctrPercent}%</p>
          {renderAreaChart('impressions', 'text-teal-600')}
        </div>

        {/* Clics */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Clics</p>
            <span className="rounded-md bg-emerald-50 p-1.5 text-emerald-700">
              <MousePointerClick className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {totals.clicks.toLocaleString('fr-FR')}
          </p>
          <p className="text-xs text-slate-500">CPC moyen : {totals.averageCpc} {totals.currency}</p>
          {renderAreaChart('clicks', 'text-emerald-600')}
        </div>

        {/* Conversions */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Conversions</p>
            <span className="rounded-md bg-teal-50 p-1.5 text-teal-700">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {totals.conversions.toLocaleString('fr-FR')}
          </p>
          <p className="text-xs text-slate-500">{totals.sales} vente(s) finalisée(s)</p>
          {renderAreaChart('conversions', 'text-teal-600')}
        </div>
      </div>

      {/* 3 Secondary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Dépenses client totales</p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {totals.clientSpends.toLocaleString('fr-FR')} {totals.currency}
          </p>
          <p className="mt-0.5 text-xs text-emerald-600 font-medium">ROI estimé : +{totals.roiPercent}%</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">CPC moyen (Coût par clic)</p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {totals.averageCpc} {totals.currency}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">Par clic qualifié</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Coût par conversion</p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {totals.costPerConversion} {totals.currency}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">Par lead ou prospect</p>
        </div>
      </div>

      {/* Campaign Details Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
        {/* Table header with search, columns picker and actions */}
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher une campagne..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowColumnPicker(!showColumnPicker)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" />
              Colonnes ({Object.values(visibleColumns).filter(Boolean).length})
            </button>

            {showColumnPicker && (
              <div className="absolute right-0 mt-2 z-20 w-48 rounded-lg border border-slate-200 bg-white p-2 shadow-lg">
                <p className="px-2 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Colonnes visibles
                </p>
                <div className="space-y-1">
                  {columnsList.map((col) => (
                    <label
                      key={col.key}
                      className="flex items-center gap-2 rounded px-2 py-1 text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={visibleColumns[col.key]}
                        onChange={(e) =>
                          setVisibleColumns({ ...visibleColumns, [col.key]: e.target.checked })
                        }
                        className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                      />
                      {col.label}
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Table content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
              <tr>
                {visibleColumns.campaignName && (
                  <th
                    onClick={() => handleSort('campaignName')}
                    className="cursor-pointer px-4 py-3 hover:bg-slate-100"
                  >
                    <div className="flex items-center gap-1">
                      Campagne <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                )}
                {visibleColumns.status && (
                  <th
                    onClick={() => handleSort('status')}
                    className="cursor-pointer px-4 py-3 hover:bg-slate-100"
                  >
                    <div className="flex items-center gap-1">
                      Statut <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                )}
                {visibleColumns.impressions && (
                  <th
                    onClick={() => handleSort('impressions')}
                    className="cursor-pointer px-4 py-3 text-right hover:bg-slate-100"
                  >
                    <div className="flex items-center justify-end gap-1">
                      Impressions <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                )}
                {visibleColumns.clicks && (
                  <th
                    onClick={() => handleSort('clicks')}
                    className="cursor-pointer px-4 py-3 text-right hover:bg-slate-100"
                  >
                    <div className="flex items-center justify-end gap-1">
                      Clics <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                )}
                {visibleColumns.ctr && (
                  <th
                    onClick={() => handleSort('ctr')}
                    className="cursor-pointer px-4 py-3 text-right hover:bg-slate-100"
                  >
                    <div className="flex items-center justify-end gap-1">
                      CTR % <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                )}
                {visibleColumns.cpc && (
                  <th
                    onClick={() => handleSort('cpc')}
                    className="cursor-pointer px-4 py-3 text-right hover:bg-slate-100"
                  >
                    <div className="flex items-center justify-end gap-1">
                      CPC <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                )}
                {visibleColumns.conversions && (
                  <th
                    onClick={() => handleSort('conversions')}
                    className="cursor-pointer px-4 py-3 text-right hover:bg-slate-100"
                  >
                    <div className="flex items-center justify-end gap-1">
                      Conversions <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                )}
                {visibleColumns.sales && (
                  <th
                    onClick={() => handleSort('sales')}
                    className="cursor-pointer px-4 py-3 text-right hover:bg-slate-100"
                  >
                    <div className="flex items-center justify-end gap-1">
                      Ventes <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                )}
                {visibleColumns.cost && (
                  <th
                    onClick={() => handleSort('cost')}
                    className="cursor-pointer px-4 py-3 text-right hover:bg-slate-100"
                  >
                    <div className="flex items-center justify-end gap-1">
                      Coût <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                )}
                {visibleColumns.revenue && (
                  <th
                    onClick={() => handleSort('revenue')}
                    className="cursor-pointer px-4 py-3 text-right hover:bg-slate-100"
                  >
                    <div className="flex items-center justify-end gap-1">
                      Revenu <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                )}
                {visibleColumns.roiPercent && (
                  <th
                    onClick={() => handleSort('roiPercent')}
                    className="cursor-pointer px-4 py-3 text-right hover:bg-slate-100"
                  >
                    <div className="flex items-center justify-end gap-1">
                      ROI % <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                )}
                {visibleColumns.cps && (
                  <th
                    onClick={() => handleSort('cps')}
                    className="cursor-pointer px-4 py-3 text-right hover:bg-slate-100"
                  >
                    <div className="flex items-center justify-end gap-1">
                      CPS <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    </div>
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredCampaigns.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-4 py-8 text-center text-slate-400">
                    Aucune campagne trouvée pour cette période.
                  </td>
                </tr>
              ) : (
                filteredCampaigns.map((camp: any) => (
                  <tr key={camp.campaignExternalId} className="hover:bg-slate-50 transition-colors">
                    {visibleColumns.campaignName && (
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {camp.campaignName}
                      </td>
                    )}
                    {visibleColumns.status && (
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            camp.status === 'ACTIVE'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {camp.status}
                        </span>
                      </td>
                    )}
                    {visibleColumns.impressions && (
                      <td className="px-4 py-3 text-right">
                        {camp.impressions.toLocaleString('fr-FR')}
                      </td>
                    )}
                    {visibleColumns.clicks && (
                      <td className="px-4 py-3 text-right font-medium text-teal-700">
                        {camp.clicks.toLocaleString('fr-FR')}
                      </td>
                    )}
                    {visibleColumns.ctr && (
                      <td className="px-4 py-3 text-right">{camp.ctr}%</td>
                    )}
                    {visibleColumns.cpc && (
                      <td className="px-4 py-3 text-right">{camp.cpc}</td>
                    )}
                    {visibleColumns.conversions && (
                      <td className="px-4 py-3 text-right font-medium text-emerald-700">
                        {camp.conversions}
                      </td>
                    )}
                    {visibleColumns.sales && (
                      <td className="px-4 py-3 text-right">{camp.sales}</td>
                    )}
                    {visibleColumns.cost && (
                      <td className="px-4 py-3 text-right font-semibold text-slate-900">
                        {camp.cost.toLocaleString('fr-FR')} {totals.currency}
                      </td>
                    )}
                    {visibleColumns.revenue && (
                      <td className="px-4 py-3 text-right font-semibold text-emerald-700">
                        {camp.revenue.toLocaleString('fr-FR')} {totals.currency}
                      </td>
                    )}
                    {visibleColumns.roiPercent && (
                      <td className="px-4 py-3 text-right font-bold text-emerald-600">
                        +{camp.roiPercent}%
                      </td>
                    )}
                    {visibleColumns.cps && (
                      <td className="px-4 py-3 text-right">{camp.cps}</td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
