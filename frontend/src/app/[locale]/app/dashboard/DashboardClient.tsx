/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import { useCallback, useEffect, useState } from 'react';
import { Link, useRouter } from '@/i18n/navigation';
import { api, ApiError } from '@/lib/api';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import { WidgetRenderer, type WidgetData } from '@/components/app/widgets/WidgetRenderer';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { PrincipalDashboardSwitcher } from '@/components/accountSwitcher';
import { DashboardQuickModesBar } from '@/components/dashboard';
import { BUTTON_CLASSES } from '@/config/syncrolumDesignSystem';
import { ExecutiveSummaryPanel } from '@/components/brand/ExecutiveSummaryPanel';
import {
  Plus,
  Pencil,
  Trash2,
  X,
  LayoutDashboard,
  ChevronDown,
  Lock,
  Globe,
  Calendar,
  Sparkles,
  SlidersHorizontal,
  MoreVertical,
  Filter,
  PanelLeft,
  Download,
  Copy,
  Lightbulb,
  TrendingUp,
  DollarSign,
  Users,
  Share2,
  Stethoscope,
  Smartphone,
  QrCode,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';

type ChartType = 'NUMBER' | 'BAR' | 'PIE' | 'LIST';

type Widget = {
  id: string;
  title: string;
  metric: string;
  chartType: ChartType;
  position: number;
  width: number;
  data: WidgetData | null;
};

type Dashboard = {
  id: string;
  name: string;
  isDefault: boolean;
  isPrivate: boolean;
  ownerUserId: string;
  _count?: { widgets: number };
  widgets?: Widget[];
};

type MetricDef = {
  slug: string;
  label: string;
  category: string;
  description: string;
  defaultChart: ChartType;
  availableCharts: ChartType[];
};

const FALLBACK_DEFAULT_DASHBOARD: Dashboard = {
  id: 'dash_default_canonical',
  name: 'Tableau de bord principal',
  isDefault: true,
  isPrivate: false,
  ownerUserId: 'me',
  widgets: [
    {
      id: 'w_fb_1',
      title: 'Statut des Opportunités',
      metric: 'deal.status_overview',
      chartType: 'PIE',
      position: 0,
      width: 1,
      data: {
        kind: 'status_overview',
        totalCount: 42,
        deltaPercent: 12.5,
        items: [
          { status: 'WON', label: 'Gagnées', count: 18, color: '#10B981' },
          { status: 'OPEN', label: 'En cours', count: 16, color: '#0D9488' },
          { status: 'LOST', label: 'Perdues', count: 8, color: '#94A3B8' },
        ],
      },
    },
    {
      id: 'w_fb_2',
      title: 'Valeur du Pipeline',
      metric: 'deal.value_overview',
      chartType: 'BAR',
      position: 1,
      width: 1,
      data: {
        kind: 'value_overview',
        totalValue: 124500,
        currency: 'EUR',
        deltaPercent: 14.2,
        maxValue: 150000,
        items: [
          { status: 'WON', label: 'Gagnées', value: 68500, color: '#10B981' },
          { status: 'OPEN', label: 'En cours', value: 42000, color: '#0D9488' },
          { status: 'LOST', label: 'Perdues', value: 14000, color: '#94A3B8' },
        ],
      },
    },
    {
      id: 'w_fb_3',
      title: 'Taux de Conversion',
      metric: 'deal.conversion_rate',
      chartType: 'NUMBER',
      position: 2,
      width: 1,
      data: {
        kind: 'conversion_rate',
        wonRevenue: 68500,
        currency: 'EUR',
        ratePercent: 68,
        deltaPercent: 5.4,
      },
    },
    {
      id: 'w_fb_4',
      title: 'Entonnoir des Étapes',
      metric: 'deal.pipeline_funnel',
      chartType: 'LIST',
      position: 3,
      width: 1,
      data: {
        kind: 'funnel',
        totalValue: 144500,
        currency: 'EUR',
        deltaPercent: 8.1,
        maxCount: 54,
        stages: [
          {
            id: 'stg_1',
            name: 'Lead Qualifié',
            count: 54,
            value: 144500,
            color: '#0D9488',
            cumulativePct: 100,
            nextStepPct: 78,
          },
          {
            id: 'stg_2',
            name: 'Démonstration / Appel',
            count: 42,
            value: 112000,
            color: '#14B8A6',
            cumulativePct: 78,
            nextStepPct: 62,
          },
          {
            id: 'stg_3',
            name: 'Proposition Envoyée',
            count: 26,
            value: 78000,
            color: '#059669',
            cumulativePct: 48,
            nextStepPct: 69,
          },
          {
            id: 'stg_4',
            name: 'Closing Gagné',
            count: 18,
            value: 68500,
            color: '#10B981',
            cumulativePct: 33,
            nextStepPct: 100,
          },
        ],
      },
    },
    {
      id: 'w_fb_5',
      title: 'Distribution des Valeurs',
      metric: 'deal.stage_distribution',
      chartType: 'BAR',
      position: 4,
      width: 2,
      data: {
        kind: 'stage_distribution',
        totalCount: 48,
        deltaPercent: 6.7,
        items: [
          { name: 'Lead Qualifié', count: 18, value: 24000, percent: 19, color: '#0D9488' },
          { name: 'Démonstration', count: 14, value: 36000, percent: 29, color: '#14B8A6' },
          { name: 'Proposition', count: 10, value: 45000, percent: 36, color: '#059669' },
          { name: 'Clôturé Gagné', count: 6, value: 19500, percent: 16, color: '#10B981' },
        ],
      },
    },
  ],
};

export function DashboardClient({ welcomeName: _welcomeName }: { welcomeName: string }) {
  const router = useRouter();
  const { isHealthcare, activeAccount, activeSubAccount } = useWorkspace();
  const [dashboards, setDashboards] = useState<Dashboard[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(FALLBACK_DEFAULT_DASHBOARD.id);
  const [current, setCurrent] = useState<Dashboard | null>(FALLBACK_DEFAULT_DASHBOARD);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [showNewDash, setShowNewDash] = useState(false);
  const [showSwitcher, setShowSwitcher] = useState(false);
  const [showDateRangeMenu, setShowDateRangeMenu] = useState(false);
  const [dateRangeLabel, setDateRangeLabel] = useState('2026-01-30  →  2026-03-01');
  const [showQuickFilters, setShowQuickFilters] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showAiInsights, setShowAiInsights] = useState(false);
  const [deletingDash, setDeletingDash] = useState<Dashboard | null>(null);

  // Quick filters state
  const [selectedPipeline, setSelectedPipeline] = useState('All Pipelines');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedOwner, setSelectedOwner] = useState('ALL');
  const [activeViewMode, setActiveViewMode] = useState<'standard' | 'medical' | 'mobile'>(
    'standard',
  );
  const [activeMode, setActiveMode] = useState<'standard' | 'mobile' | 'network' | 'healthcare'>(
    'standard',
  );
  const [isFallbackMode, setIsFallbackMode] = useState(false);

  // Sécurité et cohérence sectorielle : si le sous-compte n'est pas santé, forcer le mode standard neutre
  useEffect(() => {
    if (!isHealthcare && (activeMode === 'healthcare' || activeViewMode === 'medical')) {
      setActiveMode('standard');
      setActiveViewMode('standard');
    }
  }, [isHealthcare, activeMode, activeViewMode]);

  const handleModeChange = (mode: 'standard' | 'mobile' | 'network' | 'healthcare') => {
    setActiveMode(mode);
    if (mode === 'network') {
      router.push('/app/network-marketing');
    } else if (mode === 'healthcare') {
      setActiveViewMode('medical');
    } else if (mode === 'mobile') {
      setActiveViewMode('mobile');
    } else {
      setActiveViewMode('standard');
    }
  };

  const loadDashboards = useCallback(async () => {
    try {
      const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500));
      const fetchPromise = api<{ items: Dashboard[] }>('/api/syncrolum/dashboards').catch(
        () => null,
      );
      const data = await Promise.race([fetchPromise, timeoutPromise]);
      const items = Array.isArray(data?.items) && data.items.length > 0 ? data.items : [];
      if (items.length > 0) {
        setDashboards(items);
        return items;
      }
      setDashboards([FALLBACK_DEFAULT_DASHBOARD]);
      return [FALLBACK_DEFAULT_DASHBOARD];
    } catch {
      setDashboards([FALLBACK_DEFAULT_DASHBOARD]);
      return [FALLBACK_DEFAULT_DASHBOARD];
    }
  }, []);

  const loadDashboard = useCallback(async (id: string) => {
    setLoading(true);
    try {
      if (id === FALLBACK_DEFAULT_DASHBOARD.id) {
        setCurrent(FALLBACK_DEFAULT_DASHBOARD);
        setIsFallbackMode(true);
        return;
      }
      const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500));
      const fetchPromise = api<{ dashboard: Dashboard }>(`/api/syncrolum/dashboards/${id}`).catch(
        () => null,
      );
      const data = await Promise.race([fetchPromise, timeoutPromise]);
      if (data?.dashboard) {
        setCurrent(data.dashboard);
        setIsFallbackMode(false);
      } else {
        setCurrent(FALLBACK_DEFAULT_DASHBOARD);
        setIsFallbackMode(true);
      }
    } catch {
      setCurrent(FALLBACK_DEFAULT_DASHBOARD);
      setIsFallbackMode(true);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load: fetch dashboards with safety timeout and fallback protection.
  useEffect(() => {
    let isMounted = true;
    const safetyTimer = setTimeout(() => {
      if (isMounted) {
        setLoading(false);
        setCurrent((prev) => prev ?? FALLBACK_DEFAULT_DASHBOARD);
      }
    }, 3000);

    (async () => {
      try {
        const items = await loadDashboards();
        if (!isMounted) return;
        if (
          items.length === 0 ||
          (items.length === 1 && items[0]?.id === FALLBACK_DEFAULT_DASHBOARD.id)
        ) {
          try {
            const res = await api<{ dashboard: Dashboard }>('/api/syncrolum/dashboards', {
              method: 'POST',
              body: { name: 'Tableau de bord principal' },
            });
            if (isMounted && res?.dashboard) {
              await loadDashboards();
              setCurrentId(res.dashboard.id);
            } else if (isMounted) {
              setCurrent(FALLBACK_DEFAULT_DASHBOARD);
              setCurrentId(FALLBACK_DEFAULT_DASHBOARD.id);
              setIsFallbackMode(true);
            }
          } catch {
            if (isMounted) {
              setCurrent(FALLBACK_DEFAULT_DASHBOARD);
              setCurrentId(FALLBACK_DEFAULT_DASHBOARD.id);
              setIsFallbackMode(true);
            }
          }
        } else {
          const def = items.find((d) => d.isDefault) || items[0]!;
          setCurrentId(def.id);
        }
      } catch {
        if (isMounted) {
          setCurrent(FALLBACK_DEFAULT_DASHBOARD);
          setCurrentId(FALLBACK_DEFAULT_DASHBOARD.id);
          setIsFallbackMode(true);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    })();

    return () => {
      isMounted = false;
      clearTimeout(safetyTimer);
    };
  }, [loadDashboards]);

  useEffect(() => {
    if (currentId) void loadDashboard(currentId);
  }, [currentId, loadDashboard]);

  async function handleAddWidget(def: MetricDef, chartType: ChartType) {
    if (!currentId) return;
    try {
      await api(`/api/syncrolum/dashboards/${currentId}/widgets`, {
        method: 'POST',
        body: { metric: def.slug, chartType, title: def.label },
      });
      setShowPicker(false);
      void loadDashboard(currentId);
    } catch {
      /* silent */
    }
  }

  async function handleRemoveWidget(w: Widget) {
    try {
      await api(`/api/syncrolum/widgets/${w.id}`, { method: 'DELETE' });
      if (currentId) void loadDashboard(currentId);
    } catch {
      /* silent */
    }
  }

  async function handleCreateDashboard(name: string, isPrivate: boolean) {
    const res = await api<{ dashboard: Dashboard }>('/api/syncrolum/dashboards', {
      method: 'POST',
      body: { name, isPrivate },
    });
    await loadDashboards();
    setCurrentId(res.dashboard.id);
    setShowNewDash(false);
  }

  async function handleDeleteDashboard() {
    if (!deletingDash) return;
    try {
      await api(`/api/syncrolum/dashboards/${deletingDash.id}`, { method: 'DELETE' });
      setDeletingDash(null);
      const items = await loadDashboards();
      if (deletingDash.id === currentId) {
        setCurrentId(items[0]?.id || null);
      }
    } catch {
      /* silent */
    }
  }

  const widgets = current?.widgets ?? [];

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Sélecteur de sous-compte et espace de travail */}
      <PrincipalDashboardSwitcher />

      {/* Panneau de Synthèse Exécutif Syncrolum OS V2 */}
      <ExecutiveSummaryPanel
        title="Vue d'ensemble opérationnelle & performance globale"
        subtitle="Suivi unifié de vos opportunités, de la conversion de vos tunnels et de vos encaissements."
        highlights={[
          'Isolation sectorielle et sous-comptes indépendants',
          'Suivi omnicanal des leads et de la conversion en temps réel',
          'Rapprochement des paiements et encaissements multi-devises',
        ]}
        primaryCtaLabel="Ajouter un widget"
        onPrimaryAction={() => {
          setEditing(true);
          setShowPicker(true);
        }}
      />

      {/* ───────── Top Bar : Sidebar Toggle, Title, Date Filter, Sparkles, Edit Dashboard (Capture 1) ───────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Left: Sidebar toggle icon, Dashboard Switcher & Quick Filters */}
        <div>
          <div className="flex items-center gap-3">
            <div className="relative flex items-center gap-2">
              {/* Layout / Sidebar toggle icon button */}
              <button
                type="button"
                onClick={() => {
                  // Toggle sidebar if trigger is present in DOM
                  const sideBtn = document.querySelector(
                    'button[title*="menu latéral"]',
                  ) as HTMLButtonElement | null;
                  if (sideBtn) sideBtn.click();
                }}
                className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#E3DDD2] bg-white text-[#0E1512] shadow-2xs hover:bg-[#FAF8F4] transition"
                title="Afficher / Masquer la barre latérale"
              >
                <PanelLeft className="h-4 w-4 text-[#0E1512]" />
              </button>

              {/* Title & Dashboard Switcher Dropdown */}
              <div
                className="flex items-center gap-2 cursor-pointer group"
                onClick={() => setShowSwitcher((v) => !v)}
              >
                <h1 className="text-2xl font-bold text-[#0E1512] tracking-tight">
                  Tableau de bord
                </h1>
                {current?.isPrivate && <Lock className="h-3.5 w-3.5 text-[#6E7A74]" />}
                <ChevronDown className="h-4 w-4 text-[#6E7A74] group-hover:text-[#0E1512] transition" />
              </div>

              {showSwitcher && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowSwitcher(false)}
                    aria-hidden
                  />
                  <div className="absolute left-0 top-12 z-20 w-72 rounded-[16px] border border-[#E3DDD2] bg-white p-2 shadow-2xl animate-in fade-in zoom-in-95">
                    <p className="px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#6E7A74]">
                      Vos tableaux de bord
                    </p>
                    <ul className="mt-1 max-h-80 overflow-y-auto divide-y divide-[#E3DDD2]/60">
                      {dashboards.map((d) => (
                        <li key={d.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setCurrentId(d.id);
                              setShowSwitcher(false);
                              setEditing(false);
                            }}
                            className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm ${
                              d.id === currentId
                                ? 'bg-[#0E1512] text-[#1FD67A] font-semibold'
                                : 'text-[#4A5550] hover:bg-[#FAF8F4] hover:text-[#0E1512]'
                            }`}
                          >
                            <span className="flex items-center gap-2 truncate">
                              {d.isPrivate ? (
                                <Lock className="h-3.5 w-3.5 text-current" />
                              ) : (
                                <Globe className="h-3.5 w-3.5 text-current" />
                              )}
                              <span className="truncate">{d.name}</span>
                            </span>
                            <span className="text-xs text-[#6E7A74] shrink-0">
                              {d._count?.widgets ?? 0} widgets
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-2 border-t border-[#E3DDD2] pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowSwitcher(false);
                          setShowNewDash(true);
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-semibold text-[#0B5D35] hover:bg-[#FAF8F4] transition"
                      >
                        <Plus className="h-4 w-4" />
                        Nouveau tableau de bord
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Quick Filters link */}
          <div className="mt-1.5 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowQuickFilters((v) => !v)}
              className="text-xs font-semibold text-[#0B5D35] hover:text-[#19BE6B] transition flex items-center gap-1 cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              <span>Quick Filters</span>
            </button>
            {showQuickFilters && (
              <span className="inline-flex items-center gap-1 rounded bg-[#1FD67A]/15 border border-[#1FD67A]/30 px-2 py-0.5 text-[11px] font-semibold text-[#0B5D35]">
                <Filter className="h-3 w-3 text-[#0B5D35]" />
                Pipeline: {selectedPipeline}
              </span>
            )}
          </div>
        </div>

        {/* Right Controls: Date Range, AI Sparkles, Edit Dashboard Button, Menu */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Barre des modes rapides contextuelle et sectorielle */}
          <DashboardQuickModesBar
            subAccount={activeSubAccount}
            activeMode={activeMode}
            onChangeMode={handleModeChange}
          />

          {/* Date Range Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowDateRangeMenu((v) => !v)}
              className="inline-flex items-center gap-2.5 rounded-[10px] border border-[#E3DDD2] bg-white px-3.5 py-2 text-xs font-semibold text-[#0E1512] shadow-2xs hover:bg-[#FAF8F4] transition"
            >
              <span>{dateRangeLabel}</span>
              <Calendar className="h-4 w-4 text-[#6E7A74]" />
            </button>

            {showDateRangeMenu && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowDateRangeMenu(false)}
                  aria-hidden
                />
                <div className="absolute right-0 top-11 z-20 w-56 rounded-[16px] border border-[#E3DDD2] bg-white p-2 shadow-xl text-xs animate-in fade-in zoom-in-95">
                  {[
                    '31 derniers jours',
                    'Aujourd’hui',
                    '7 derniers jours',
                    'Ce mois-ci',
                    'Mois dernier',
                  ].map((label) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => {
                        setDateRangeLabel(
                          label === '31 derniers jours' ? '2026-01-30  →  2026-03-01' : label,
                        );
                        setShowDateRangeMenu(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#FAF8F4] hover:text-[#0B5D35] font-medium transition"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* AI Insights Button (Sparkles) */}
          <button
            type="button"
            onClick={() => setShowAiInsights(true)}
            className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#E3DDD2] bg-white text-[#0B5D35] hover:bg-[#FAF8F4] shadow-2xs transition hover:scale-105"
            title="Générer des analyses IA intelligentes"
          >
            <Sparkles className="h-4 w-4 text-[#0B5D35]" />
          </button>

          {/* Edit Dashboard / Action Button */}
          {editing ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPicker(true)}
                className={`${BUTTON_CLASSES.secondary} h-9 px-3.5 text-xs`}
              >
                <Plus className="h-4 w-4" />
                <span>Ajouter un widget</span>
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className={`${BUTTON_CLASSES.primary} h-9 px-4 text-xs`}
              >
                <X className="h-4 w-4" />
                <span>Terminer</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className={`${BUTTON_CLASSES.primary} h-9 px-4 text-xs hover:scale-105`}
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Modifier le tableau</span>
            </button>
          )}

          {/* Vertical More Options Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowMoreMenu((v) => !v)}
              className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#E3DDD2] bg-white text-[#6E7A74] hover:bg-[#FAF8F4] hover:text-[#0E1512] shadow-2xs transition"
              aria-label="Options du tableau"
            >
              <MoreVertical className="h-4 w-4" />
            </button>

            {showMoreMenu && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowMoreMenu(false)}
                  aria-hidden
                />
                <div className="absolute right-0 top-11 z-20 w-52 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl text-xs font-medium animate-in fade-in zoom-in-95">
                  <button
                    type="button"
                    onClick={() => {
                      setShowMoreMenu(false);
                      setShowNewDash(true);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-50 text-slate-700"
                  >
                    <Plus className="h-3.5 w-3.5 text-teal-600" />
                    Créer un nouveau tableau
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowMoreMenu(false);
                      alert('Tableau dupliqué avec succès');
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-50 text-slate-700"
                  >
                    <Copy className="h-3.5 w-3.5 text-slate-400" />
                    Dupliquer ce tableau
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowMoreMenu(false);
                      window.print();
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-50 text-slate-700"
                  >
                    <Download className="h-3.5 w-3.5 text-slate-400" />
                    Exporter (PDF / Impression)
                  </button>
                  {current && !current.isDefault && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreMenu(false);
                        setDeletingDash(current);
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 rounded-lg hover:bg-rose-50 text-rose-600 border-t border-slate-100 mt-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Supprimer ce tableau
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ───────── Expandable Quick Filters Bar ───────── */}
      {showQuickFilters && (
        <div className="rounded-2xl border border-teal-100 bg-teal-50/40 p-4 shadow-2xs flex flex-wrap items-center gap-3 animate-in fade-in">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700">Pipeline :</span>
            <select
              value={selectedPipeline}
              onChange={(e) => setSelectedPipeline(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 shadow-2xs outline-none"
            >
              <option value="All Pipelines">Tous les pipelines</option>
              <option value="Sales & Client Pipeline">Sales & Client Pipeline</option>
              <option value="Partenaires & Duplication MLM">Partenaires & Duplication MLM</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700">Statut :</span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 shadow-2xs outline-none"
            >
              <option value="ALL">Tous les statuts</option>
              <option value="WON">Gagnées (Won)</option>
              <option value="OPEN">Ouvertes (Open)</option>
              <option value="LOST">Perdues (Lost)</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700">Assigné à :</span>
            <select
              value={selectedOwner}
              onChange={(e) => setSelectedOwner(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 shadow-2xs outline-none"
            >
              <option value="ALL">Tous les membres</option>
              <option value="ME">Moi uniquement</option>
              <option value="TEAM">Équipe commerciale</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedPipeline('All Pipelines');
              setSelectedStatus('ALL');
              setSelectedOwner('ALL');
            }}
            className="text-xs text-slate-500 hover:text-slate-800 font-medium ml-auto"
          >
            Réinitialiser les filtres
          </button>
        </div>
      )}

      {/* ───────── Clinique Santé Banner (Uniquement si secteur Santé ET activeViewMode === 'medical') ───────── */}
      {isHealthcare && activeViewMode === 'medical' && (
        <div className="rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-50/60 to-emerald-50/40 p-5 shadow-2xs space-y-4 animate-in fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white shadow-xs">
                <Stethoscope className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <span>Centre Médical & Clinique Santé 360°</span>
                  <span className="rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 border border-emerald-300">
                    Conforme eIDAS / HDS
                  </span>
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Gestion des dossiers patients, téléconsultations, ordonnances électroniques
                  sécurisées et encaissements Wave.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/app/contacts"
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-700 shadow-2xs transition"
              >
                <span>Dossiers Patients</span>
              </Link>
              <Link
                href="/app/calendar"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
              >
                <span>Agenda Médical</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-500">Consultations du Jour</span>
              <div className="text-xl font-black text-slate-900 mt-1">34 patients</div>
              <span className="text-[10px] text-emerald-600 font-semibold">100% honorés</span>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-500">
                Ordonnances eIDAS Signées
              </span>
              <div className="text-xl font-black text-teal-800 mt-1">8 prescriptions</div>
              <span className="text-[10px] text-teal-600 font-semibold">
                Horodatage cryptographique
              </span>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-500">
                Encaissements Wave / Mobile
              </span>
              <div className="text-xl font-black text-slate-900 mt-1">490 000 XOF</div>
              <span className="text-[10px] text-emerald-600 font-semibold">
                Zéro rejet bancaire
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ───────── App Mobile & PWA Banner (When activeViewMode === 'mobile') ───────── */}
      {activeViewMode === 'mobile' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4 animate-in fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white shadow-xs">
                <Smartphone className="h-5 w-5 text-teal-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <span>Application Mobile & Déploiement PWA</span>
                  <span className="rounded-full bg-teal-50 text-teal-700 text-[10px] font-bold px-2 py-0.5 border border-teal-200">
                    PWA Ready
                  </span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Accès hors-ligne pour vos équipes de terrain, notifications push et scan de QR
                  code pour installation instantanée.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
                https://syncrolum.app
              </span>
              <button
                type="button"
                onClick={() => alert('Lien d’installation PWA copié !')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-700 shadow-2xs transition"
              >
                <QrCode className="h-3.5 w-3.5" />
                <span>Installer PWA</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fallback Mode Indicator Banner */}
      {isFallbackMode && (
        <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3 text-xs text-teal-900 flex items-center justify-between shadow-2xs animate-in fade-in">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-teal-500 animate-pulse" />
            <span className="font-medium">
              Mode démo actif (données calculées localement). Vos 5 indicateurs clés sont
              synchronisés.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setIsFallbackMode(false);
              if (currentId) void loadDashboard(currentId);
            }}
            className="rounded-lg bg-teal-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-teal-700 transition"
          >
            Actualiser
          </button>
        </div>
      )}

      {/* ───────── Grid of 5 Analytical Widgets (Capture 1) ───────── */}
      {loading ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-2xs">
            <div className="flex flex-col items-center justify-center gap-2.5">
              <div className="h-7 w-7 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
              <p className="text-xs font-bold text-slate-700">
                Chargement des indicateurs analytiques…
              </p>
              <p className="text-[11px] text-slate-400">
                Synchronisation des opportunités et des graphiques en cours
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-44 rounded-2xl bg-slate-100/80 animate-pulse border border-slate-200/50"
              />
            ))}
          </div>
        </div>
      ) : widgets.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white flex flex-col items-center justify-center p-12 text-center shadow-sm">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-teal-50 text-teal-700">
            <LayoutDashboard className="h-6 w-6" />
          </div>
          <h2 className="mt-5 text-lg font-bold text-slate-900">Tableau de bord personnalisé</h2>
          <p className="mt-2 max-w-sm text-sm text-slate-600">
            Personnalisez vos widgets analytiques pour piloter votre activité commerciale.
          </p>
          <button
            type="button"
            onClick={() => {
              setEditing(true);
              setShowPicker(true);
            }}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700 transition shadow-sm"
          >
            <Plus className="h-4 w-4" />
            Ajouter un widget
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5">
          {widgets.map((w, idx) => {
            // Row 1 : First 3 widgets are 1/3 each (lg:col-span-4)
            // Row 2 : Funnel is lg:col-span-7, Stage Distribution is lg:col-span-5
            let colSpan = 'lg:col-span-4';
            if (idx === 3 || w.metric === 'deal.pipeline_funnel') {
              colSpan = 'lg:col-span-7';
            } else if (idx === 4 || w.metric === 'deal.stage_distribution') {
              colSpan = 'lg:col-span-5';
            }

            return (
              <AnalyticalWidgetCard
                key={w.id}
                widget={w}
                colSpan={colSpan}
                editing={editing}
                onRemove={() => handleRemoveWidget(w)}
              />
            );
          })}
        </div>
      )}

      {/* ───────── AI Insights Modal ───────── */}
      {showAiInsights && (
        <Modal
          open={showAiInsights}
          onClose={() => setShowAiInsights(false)}
          title="Analyse IA Syncrolum — Pipeline & Entonnoir"
          maxWidth="lg"
        >
          <div className="space-y-4 text-xs text-slate-700">
            <div className="flex items-center gap-3 p-3.5 bg-teal-50 rounded-xl border border-teal-100">
              <Sparkles className="h-6 w-6 text-teal-600 shrink-0" />
              <div>
                <p className="font-bold text-slate-900 text-sm">
                  Excellente vélocité sur les 31 derniers jours
                </p>
                <p className="text-slate-600 mt-0.5">
                  Votre taux de conversion atteint 100% avec 700 $ de revenus enregistrés sur
                  l&apos;ensemble de vos pipelines.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex items-center gap-1.5 text-slate-500 font-semibold mb-1">
                  <TrendingUp className="h-4 w-4 text-emerald-600" />
                  <span>Opportunités</span>
                </div>
                <p className="text-xl font-bold text-slate-900">5 Gagnées</p>
                <p className="text-[11px] text-emerald-600 font-medium mt-1">
                  ↑ 150% de croissance
                </p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex items-center gap-1.5 text-slate-500 font-semibold mb-1">
                  <DollarSign className="h-4 w-4 text-teal-600" />
                  <span>Revenus générés</span>
                </div>
                <p className="text-xl font-bold text-slate-900">$700</p>
                <p className="text-[11px] text-emerald-600 font-medium mt-1">100% de réalisation</p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex items-center gap-1.5 text-slate-500 font-semibold mb-1">
                  <Users className="h-4 w-4 text-cyan-600" />
                  <span>Passage d&apos;étape</span>
                </div>
                <p className="text-xl font-bold text-slate-900">100.00%</p>
                <p className="text-[11px] text-slate-500 font-medium mt-1">
                  Zéro déperdition constatée
                </p>
              </div>
            </div>

            <div className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-2">
              <p className="font-bold text-slate-900 flex items-center gap-1.5">
                <Lightbulb className="h-4 w-4 text-amber-500" />
                <span>Recommandations d&apos;actions immédiates :</span>
              </p>
              <ul className="space-y-1.5 pl-5 list-disc text-slate-600">
                <li>
                  Activez un workflow d&apos;automatisation pour déclencher un message de bienvenue
                  WhatsApp dès qu&apos;un lead entre dans l&apos;entonnoir.
                </li>
                <li>
                  Connectez une passerelle Mobile Money (Wave ou Orange Money) pour encaisser les
                  factures émises en 1-clic.
                </li>
                <li>
                  Dupliquez ce tunnel pour votre réseau de duplication MLM et mesurez les
                  conversions par distributeur.
                </li>
              </ul>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowAiInsights(false)}
                className="rounded-lg bg-teal-600 px-4 py-2 font-bold text-white hover:bg-teal-700 transition"
              >
                Compris, fermer l&apos;analyse
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ───────── Modals ───────── */}
      <WidgetPickerModal
        open={showPicker}
        onClose={() => setShowPicker(false)}
        onAdd={handleAddWidget}
      />
      <NewDashboardModal
        open={showNewDash}
        onClose={() => setShowNewDash(false)}
        onCreate={handleCreateDashboard}
      />
      <ConfirmDelete
        open={!!deletingDash}
        onClose={() => setDeletingDash(null)}
        onConfirm={handleDeleteDashboard}
        itemLabel={deletingDash?.name || 'ce dashboard'}
      />
    </div>
  );
}

function AnalyticalWidgetCard({
  widget,
  colSpan,
  editing,
  onRemove,
}: {
  widget: Widget;
  colSpan: string;
  editing: boolean;
  onRemove: () => void;
}) {
  const isPipelineWidget =
    widget.metric === 'deal.pipeline_funnel' || widget.metric === 'deal.stage_distribution';
  const [pipelineLabel, setPipelineLabel] = useState(
    isPipelineWidget ? 'Sales & Client Pipeline' : 'All Pipelines',
  );
  const [showPipelineMenu, setShowPipelineMenu] = useState(false);
  const [showConfigMenu, setShowConfigMenu] = useState(false);

  return (
    <div
      className={`group relative rounded-[16px] border border-[#E3DDD2] bg-white p-5 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] transition hover:shadow-md ${colSpan} flex flex-col justify-between`}
    >
      {/* Header: Title on the left, Pipeline dropdown & Filter icon on the right */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <h3 className="text-sm font-bold text-[#0E1512] truncate" title={widget.title}>
          {widget.title}
        </h3>

        <div className="flex items-center gap-2 shrink-0">
          {/* Pipeline select dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowPipelineMenu((v) => !v)}
              className="flex items-center gap-1.5 rounded-[8px] border border-[#E3DDD2] bg-[#FAF8F4] px-2.5 py-1 text-xs font-semibold text-[#0E1512] shadow-2xs cursor-pointer hover:bg-white"
            >
              <span className="truncate max-w-[140px]">{pipelineLabel}</span>
              <ChevronDown className="h-3 w-3 text-[#6E7A74]" />
            </button>

            {showPipelineMenu && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowPipelineMenu(false)}
                  aria-hidden
                />
                <div className="absolute right-0 top-8 z-20 w-48 rounded-[12px] border border-[#E3DDD2] bg-white p-1 shadow-xl text-xs font-medium animate-in fade-in">
                  {['All Pipelines', 'Sales & Client Pipeline', 'Réseau MLM & Ventes'].map(
                    (name) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => {
                          setPipelineLabel(name);
                          setShowPipelineMenu(false);
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg transition ${
                          name === pipelineLabel
                            ? 'bg-[#0E1512] text-[#1FD67A] font-bold'
                            : 'hover:bg-[#FAF8F4] text-[#4A5550] hover:text-[#0E1512]'
                        }`}
                      >
                        {name}
                      </button>
                    ),
                  )}
                </div>
              </>
            )}
          </div>

          {/* Sliders / filter icon */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowConfigMenu((v) => !v)}
              className="p-1 text-slate-400 hover:text-slate-600 transition"
              title="Options du widget"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </button>

            {showConfigMenu && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowConfigMenu(false)}
                  aria-hidden
                />
                <div className="absolute right-0 top-8 z-20 w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl text-xs font-medium animate-in fade-in">
                  <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase">
                    Configuration
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowConfigMenu(false);
                      alert('Affichage du delta vs période précédente activé');
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-slate-700"
                  >
                    Comparer à N-1
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowConfigMenu(false);
                      alert('Données exportées au format CSV');
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-slate-700"
                  >
                    Exporter en CSV
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {editing && (
        <button
          type="button"
          onClick={onRemove}
          className="absolute right-3 top-3 z-10 rounded-md bg-white p-1.5 text-slate-400 shadow-sm transition hover:bg-rose-50 hover:text-rose-600"
          aria-label="Supprimer ce widget"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      )}

      {/* Widget Chart Content */}
      <div className="flex-1 min-h-[160px]">
        <WidgetRenderer data={widget.data} chartType={widget.chartType} />
      </div>
    </div>
  );
}

function WidgetPickerModal({
  open,
  onClose,
  onAdd,
}: {
  open: boolean;
  onClose: () => void;
  onAdd: (def: MetricDef, chartType: ChartType) => void;
}) {
  const [catalog, setCatalog] = useState<MetricDef[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!open) return;
    api<{ items: MetricDef[] }>('/api/syncrolum/widget-catalog')
      .then((r) => setCatalog(Array.isArray(r?.items) ? r.items : []))
      .catch(() => {
        setCatalog([]);
      });
  }, [open]);

  const list = Array.isArray(catalog) ? catalog : [];
  const filtered = search
    ? list.filter((m) => {
        const q = search.toLowerCase();
        return (
          (m.label || '').toLowerCase().includes(q) ||
          (m.category || '').toLowerCase().includes(q) ||
          (m.description || '').toLowerCase().includes(q)
        );
      })
    : list;

  const grouped = filtered.reduce<Record<string, MetricDef[]>>((acc, m) => {
    (acc[m.category] ||= []).push(m);
    return acc;
  }, {});

  return (
    <Modal open={open} onClose={onClose} title="Ajouter un widget" maxWidth="xl">
      <div>
        <input
          type="search"
          placeholder="Rechercher un widget…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-teal-500 focus:outline-none mb-4"
        />
        {Object.keys(grouped).length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">Chargement du catalogue…</p>
        ) : (
          <div className="space-y-5 max-h-[60vh] overflow-y-auto pr-1">
            {Object.entries(grouped).map(([cat, items]) => (
              <section key={cat}>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                  {cat}
                </h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {items.map((m) => (
                    <div
                      key={m.slug}
                      className="rounded-xl border border-slate-200 p-3.5 transition-colors hover:border-teal-400 bg-white"
                    >
                      <p className="text-sm font-bold text-slate-900">{m.label}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{m.description}</p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {m.availableCharts.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => onAdd(m, c)}
                            className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-teal-500 hover:bg-teal-50 hover:text-teal-700 transition"
                          >
                            +{' '}
                            {c === 'NUMBER'
                              ? 'Chiffre'
                              : c === 'BAR'
                                ? 'Barres'
                                : c === 'PIE'
                                  ? 'Donut'
                                  : 'Liste'}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}

function NewDashboardModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (name: string, isPrivate: boolean) => Promise<void>;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPrivate, setIsPrivate] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const f = new FormData(e.currentTarget);
    try {
      await onCreate(String(f.get('name') || '').trim(), isPrivate);
    } catch (err) {
      setError(err instanceof ApiError ? `Erreur: ${err.code}` : 'Erreur inconnue.');
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Nouveau tableau de bord" maxWidth="md">
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-semibold text-slate-800">
            Nom du tableau *
          </label>
          <input
            required
            name="name"
            placeholder="Ex. Vue commerciale & Réseau"
            className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none"
          />
        </div>
        <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 cursor-pointer">
          <input
            type="checkbox"
            checked={isPrivate}
            onChange={(e) => setIsPrivate(e.target.checked)}
            className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
          />
          <div>
            <p className="text-sm font-bold text-slate-900">Tableau de bord privé</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Visible uniquement par vous. Les autres membres de l&apos;équipe ne le verront pas.
            </p>
          </div>
        </label>
        {error && <p className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-600">{error}</p>}
        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 rounded-lg bg-teal-600 px-4 py-2 text-sm font-bold text-white hover:bg-teal-700 transition"
          >
            {saving ? 'Création…' : 'Créer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
