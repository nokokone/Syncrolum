'use client';

import React, { useState, useEffect } from 'react';
import {
  Eye,
  Users,
  CheckCircle2,
  TrendingUp,
  MousePointerClick,
  Calendar,
  Globe,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  BarChart3,
  Activity,
  Layers,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';

interface AnalyticsReport {
  period: '7d' | '30d' | '90d' | 'all';
  totalViews: number;
  uniqueVisitors: number;
  formSubmissions: number;
  ctaClicks: number;
  conversionRate: number;
  timeline: Array<{
    date: string;
    views: number;
    uniqueVisitors: number;
    conversions: number;
  }>;
  topPages: Array<{
    path: string;
    views: number;
    percentage: number;
  }>;
  topReferrers: Array<{
    source: string;
    count: number;
    percentage: number;
  }>;
  recentEvents: Array<{
    id: string;
    eventType: string;
    path: string;
    visitorHash: string;
    createdAt: string;
    metadata?: Record<string, unknown>;
  }>;
  hasData: boolean;
}

interface AIStudioAnalyticsTabProps {
  projectId: string;
  projectSlug?: string;
  publishedUrl?: string | null | undefined;
}

export function AIStudioAnalyticsTab({
  projectId,
  projectSlug,
  publishedUrl,
}: AIStudioAnalyticsTabProps) {
  const { toast } = useToast();
  const [period, setPeriod] = useState<'7d' | '30d' | '90d' | 'all'>('30d');
  const [loading, setLoading] = useState<boolean>(true);
  const [report, setReport] = useState<AnalyticsReport | null>(null);

  const fetchAnalytics = async (selectedPeriod: '7d' | '30d' | '90d' | 'all') => {
    setLoading(true);
    try {
      const res = await api<{
        analytics: AnalyticsReport;
      }>(`/api/syncrolum/ai-studio/projects/${projectId}/analytics?period=${selectedPeriod}`);
      if (res?.analytics) {
        setReport(res.analytics);
      }
    } catch {
      toast('Erreur lors de la récupération des statistiques.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchAnalytics(period);
  }, [projectId, period]);

  const handlePeriodChange = (newPeriod: '7d' | '30d' | '90d' | 'all') => {
    setPeriod(newPeriod);
  };

  // Calcul du max pour la mise à l'échelle du graphique SVG
  const maxViews = report?.timeline ? Math.max(...report.timeline.map((d) => d.views), 5) : 10;

  return (
    <div className="space-y-6">
      {/* En-tête avec Sélecteur de Période & Rafraîchissement */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-600">
              <BarChart3 className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              Statistiques & Télémétrie en Temps Réel
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Zéro statistique fictive : seules les visites, clics et soumissions réels sont
            comptabilisés.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Sélecteur de période */}
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs">
            {(
              [
                { id: '7d', label: '7 jours' },
                { id: '30d', label: '30 jours' },
                { id: '90d', label: '90 jours' },
                { id: 'all', label: 'Tout' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handlePeriodChange(opt.id)}
                className={`px-3 py-1.5 font-medium rounded-md transition-colors ${
                  period === opt.id
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => fetchAnalytics(period)}
            disabled={loading}
            className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-teal-700 transition-colors disabled:opacity-50"
            title="Rafraîchir les données"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Cartes KPIs Réelles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 : Vues Totales */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Vues de pages
            </span>
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center">
              <Eye className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">{report?.totalViews ?? 0}</span>
            <span className="text-xs text-slate-400">chargements</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-teal-500"></span>
            Pages compilées & déployées
          </div>
        </div>

        {/* KPI 2 : Visiteurs Uniques */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Visiteurs Uniques
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">{report?.uniqueVisitors ?? 0}</span>
            <span className="text-xs text-slate-400">sessions anonymes</span>
          </div>
          <div className="mt-2 text-xs text-emerald-700 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            Hash SHA-256 respectueux RGPD
          </div>
        </div>

        {/* KPI 3 : Formulaires & Leads */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Conversions & Leads
            </span>
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">
              {report?.formSubmissions ?? 0}
            </span>
            <span className="text-xs text-slate-400">formulaires envoyés</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center gap-1">
            <span>Clics CTA :</span>
            <span className="font-semibold text-slate-700">{report?.ctaClicks ?? 0}</span>
          </div>
        </div>

        {/* KPI 4 : Taux de Conversion */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Taux de Conversion
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">
              {report?.conversionRate ? `${report.conversionRate}%` : '0%'}
            </span>
            <span className="text-xs text-slate-400">leads / visiteurs</span>
          </div>
          <div className="mt-2 text-xs text-slate-500">Objectif recommandé : &gt; 2.5%</div>
        </div>
      </div>

      {/* Graphique d'Évolution Journalière SVG (Teal / Vert) */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Évolution du Trafic & des Visites</h3>
            <p className="text-xs text-slate-500">
              Répartition quotidienne des vues et des conversions sur la période sélectionnée.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-teal-600"></span>
              <span className="text-slate-600">Vues de pages</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
              <span className="text-slate-600">Conversions (leads)</span>
            </div>
          </div>
        </div>

        {/* Zone Graphique */}
        {report?.hasData && report.timeline.length > 0 ? (
          <div className="relative h-56 w-full flex items-end gap-1 sm:gap-2 pt-6 pb-2 border-b border-slate-200">
            {report.timeline.map((point, index) => {
              const heightPercent = Math.max(
                (point.views / maxViews) * 100,
                point.views > 0 ? 8 : 2,
              );
              const convHeightPercent = Math.max(
                (point.conversions / maxViews) * 100,
                point.conversions > 0 ? 6 : 0,
              );

              return (
                <div
                  key={point.date}
                  className="flex-1 flex flex-col items-center justify-end h-full group relative"
                >
                  {/* Infobulle au survol */}
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-12 z-20 bg-slate-900 text-white text-[11px] rounded-md px-2.5 py-1.5 pointer-events-none whitespace-nowrap shadow-md">
                    <p className="font-semibold">{point.date}</p>
                    <p className="text-teal-300">
                      {point.views} vue{point.views > 1 ? 's' : ''}
                    </p>
                    <p className="text-emerald-300">
                      {point.conversions} conversion{point.conversions > 1 ? 's' : ''}
                    </p>
                  </div>

                  {/* Barre Conversion */}
                  {point.conversions > 0 && (
                    <div
                      style={{ height: `${convHeightPercent}%` }}
                      className="w-full max-w-[12px] bg-emerald-500 rounded-t-sm z-10 transition-all duration-300"
                    ></div>
                  )}

                  {/* Barre Vues */}
                  <div
                    style={{ height: `${heightPercent}%` }}
                    className={`w-full max-w-[16px] rounded-t-sm transition-all duration-300 ${
                      point.views > 0 ? 'bg-teal-600 group-hover:bg-teal-700' : 'bg-slate-100'
                    }`}
                  ></div>

                  {/* Date en bas (tous les X points pour éviter l'encombrement) */}
                  {(index % Math.ceil(report.timeline.length / 7) === 0 ||
                    index === report.timeline.length - 1) && (
                    <span className="absolute -bottom-6 text-[10px] text-slate-400 font-medium">
                      {point.date.slice(5)}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          /* État vide soigné si 0 événement */
          <div className="py-12 px-4 text-center bg-slate-50 rounded-lg border border-dashed border-slate-300">
            <div className="w-12 h-12 rounded-full bg-teal-50 border border-teal-200 text-teal-600 mx-auto flex items-center justify-center mb-3">
              <Activity className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-bold text-slate-800">
              Aucune visite enregistrée pour le moment
            </h4>
            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1.5">
              Votre tableau de bord analytique est prêt et branché à la télémétrie native. Dès que
              vous publierez votre projet et partagerez votre lien, les statistiques s’afficheront
              ici automatiquement en temps réel.
            </p>
            {publishedUrl ? (
              <a
                href={publishedUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 bg-white border border-teal-200 px-3 py-1.5 rounded-lg hover:bg-teal-50 shadow-xs"
              >
                <span>Ouvrir le site publié pour tester</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            ) : (
              <div className="mt-3 text-xs text-slate-400">
                Pensez à déployer votre projet dans l’onglet <strong>Publier</strong> pour obtenir
                votre URL publique.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Grille 2 Colonnes : Top Pages & Sources de Trafic */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Pages */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-teal-600" />
              Pages les plus consultées
            </h3>
            <span className="text-xs text-slate-500">Par volume de requêtes</span>
          </div>

          {report?.topPages && report.topPages.length > 0 ? (
            <div className="space-y-3">
              {report.topPages.map((page) => (
                <div key={page.path} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-slate-800 truncate font-mono">{page.path}</span>
                    <span className="text-slate-500">
                      {page.views} vues ({page.percentage}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-teal-600 h-1.5 rounded-full"
                      style={{ width: `${page.percentage}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-slate-400">
              Aucune vue de page enregistrée pour l’instant.
            </div>
          )}
        </div>

        {/* Sources de Trafic (Referrers & UTMs) */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Globe className="w-4 h-4 text-emerald-600" />
              Sources de Trafic & Campagnes
            </h3>
            <span className="text-xs text-slate-500">Origine des visiteurs</span>
          </div>

          {report?.topReferrers && report.topReferrers.length > 0 ? (
            <div className="space-y-3">
              {report.topReferrers.map((ref) => (
                <div key={ref.source} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-slate-800 truncate">{ref.source}</span>
                    <span className="text-slate-500">
                      {ref.count} clics ({ref.percentage}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-emerald-600 h-1.5 rounded-full"
                      style={{ width: `${ref.percentage}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-slate-400">
              Aucune source de trafic détectée pour l’instant.
            </div>
          )}
        </div>
      </div>

      {/* Journal des 25 Derniers Événements Réels */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Activity className="w-4 h-4 text-teal-600" />
              Journal des Événements Récents
            </h3>
            <p className="text-xs text-slate-500">
              Dernières interactions captées par la passerelle de télémétrie.
            </p>
          </div>
          <span className="text-xs text-slate-400">
            {report?.recentEvents?.length ?? 0} événement
            {report?.recentEvents?.length !== 1 ? 's' : ''}
          </span>
        </div>

        {report?.recentEvents && report.recentEvents.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-semibold">
                  <th className="pb-2">Type d’événement</th>
                  <th className="pb-2">Page</th>
                  <th className="pb-2">Session Visiteur</th>
                  <th className="pb-2 text-right">Horodatage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.recentEvents.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          ev.eventType === 'PAGE_VIEW'
                            ? 'bg-teal-50 text-teal-700 border border-teal-200'
                            : ev.eventType === 'FORM_SUBMIT'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : ev.eventType === 'CTA_CLICK'
                                ? 'bg-slate-100 text-slate-700 border border-slate-200'
                                : 'bg-slate-50 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {ev.eventType}
                      </span>
                    </td>
                    <td className="py-2.5 font-mono text-slate-800 truncate max-w-[200px]">
                      {ev.path}
                    </td>
                    <td className="py-2.5 text-slate-500 font-mono text-[11px]">
                      {ev.visitorHash}
                    </td>
                    <td className="py-2.5 text-right text-slate-400">
                      {new Date(ev.createdAt).toLocaleTimeString('fr-FR', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-slate-400">
            Aucun événement enregistré. Partagez votre lien public pour tester le tracking.
          </div>
        )}
      </div>
    </div>
  );
}
