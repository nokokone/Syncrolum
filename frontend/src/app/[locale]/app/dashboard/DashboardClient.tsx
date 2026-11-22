'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import { WidgetRenderer, type WidgetData } from '@/components/app/widgets/WidgetRenderer';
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

export function DashboardClient({ welcomeName: _welcomeName }: { welcomeName: string }) {
  const [dashboards, setDashboards] = useState<Dashboard[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [current, setCurrent] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [showNewDash, setShowNewDash] = useState(false);
  const [showSwitcher, setShowSwitcher] = useState(false);
  const [showDateRangeMenu, setShowDateRangeMenu] = useState(false);
  const [dateRangeLabel, setDateRangeLabel] = useState('2026-01-30  →  2026-03-01');
  const [showQuickFilters, setShowQuickFilters] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [deletingDash, setDeletingDash] = useState<Dashboard | null>(null);

  const loadDashboards = useCallback(async () => {
    const data = await api<{ items: Dashboard[] }>('/api/syncrolum/dashboards');
    setDashboards(data.items);
    return data.items;
  }, []);

  const loadDashboard = useCallback(async (id: string) => {
    setLoading(true);
    try {
      const data = await api<{ dashboard: Dashboard }>(`/api/syncrolum/dashboards/${id}`);
      setCurrent(data.dashboard);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load: fetch dashboards, if none, create a default one.
  useEffect(() => {
    (async () => {
      const items = await loadDashboards();
      if (items.length === 0) {
        try {
          const res = await api<{ dashboard: Dashboard }>('/api/syncrolum/dashboards', {
            method: 'POST',
            body: { name: 'Tableau de bord principal' },
          });
          await loadDashboards();
          setCurrentId(res.dashboard.id);
        } catch {
          /* silent */
        }
      } else {
        const def = items.find((d) => d.isDefault) || items[0]!;
        setCurrentId(def.id);
      }
    })();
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
      {/* ───────── Top Bar : Title, Date Filter, Sparkles, Edit Dashboard (Capture 1) ───────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Left: Switcher & Quick Filters */}
        <div>
          <div className="flex items-center gap-3">
            <div className="relative flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowSwitcher((v) => !v)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 shadow-2xs hover:bg-slate-50 transition"
                title="Tableaux de bord"
              >
                <LayoutDashboard className="h-4 w-4 text-slate-700" />
              </button>
              <div
                className="flex items-center gap-2 cursor-pointer group"
                onClick={() => setShowSwitcher((v) => !v)}
              >
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Dashboard</h1>
                {current?.isPrivate && <Lock className="h-3.5 w-3.5 text-slate-400" />}
                <ChevronDown className="h-4 w-4 text-slate-400 group-hover:text-slate-600 transition" />
              </div>

              {showSwitcher && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowSwitcher(false)}
                    aria-hidden
                  />
                  <div className="absolute left-0 top-12 z-20 w-72 rounded-xl border border-slate-200 bg-white p-2 shadow-2xl">
                    <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Vos tableaux de bord
                    </p>
                    <ul className="mt-1 max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {dashboards.map((d) => (
                        <li key={d.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setCurrentId(d.id);
                              setShowSwitcher(false);
                              setEditing(false);
                            }}
                            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm ${
                              d.id === currentId
                                ? 'bg-teal-50 text-teal-800 font-semibold'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              {d.isPrivate ? (
                                <Lock className="h-3.5 w-3.5 text-slate-400" />
                              ) : (
                                <Globe className="h-3.5 w-3.5 text-slate-400" />
                              )}
                              <span className="truncate">{d.name}</span>
                            </span>
                            <span className="text-xs text-slate-400">
                              {d._count?.widgets ?? 0} widgets
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-2 border-t border-slate-200 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowSwitcher(false);
                          setShowNewDash(true);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold text-teal-700 hover:bg-teal-50 transition"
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
              className="text-xs font-semibold text-teal-600 hover:text-teal-700 transition flex items-center gap-1"
            >
              <Plus className="h-3 w-3" />
              <span>Quick Filters</span>
            </button>
            {showQuickFilters && (
              <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                <Filter className="h-3 w-3 text-slate-500" />
                Pipeline: Actif
              </span>
            )}
          </div>
        </div>

        {/* Right Controls: Date Range, AI Sparkles, Edit Dashboard Button, Menu */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Date Range Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowDateRangeMenu((v) => !v)}
              className="inline-flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition"
            >
              <span>{dateRangeLabel}</span>
              <Calendar className="h-4 w-4 text-slate-400" />
            </button>

            {showDateRangeMenu && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowDateRangeMenu(false)}
                  aria-hidden
                />
                <div className="absolute right-0 top-11 z-20 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl text-xs">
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
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-teal-50 hover:text-teal-700 font-medium transition"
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
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-2xs transition"
            title="AI Insights"
          >
            <Sparkles className="h-4 w-4 text-slate-600" />
          </button>

          {/* Edit Dashboard / Action Button */}
          {editing ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPicker(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-teal-600 bg-teal-50 px-3.5 py-2 text-xs font-bold text-teal-700 hover:bg-teal-100 transition shadow-xs"
              >
                <Plus className="h-4 w-4" />
                <span>Ajouter un widget</span>
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 transition shadow-xs"
              >
                <X className="h-4 w-4" />
                <span>Terminer</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700 transition shadow-xs"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit Dashboard</span>
            </button>
          )}

          {/* Vertical More Options Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowMoreMenu((v) => !v)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 shadow-2xs transition"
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
                <div className="absolute right-0 top-11 z-20 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => {
                      setShowMoreMenu(false);
                      setShowNewDash(true);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-50 text-slate-700"
                  >
                    Créer un nouveau tableau
                  </button>
                  {current && !current.isDefault && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreMenu(false);
                        setDeletingDash(current);
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-rose-50 text-rose-600"
                    >
                      Supprimer ce tableau
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ───────── Grid of 5 Analytical Widgets (Capture 1) ───────── */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-16 text-center text-slate-400 font-medium">
          Chargement des indicateurs…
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
  const pipelineLabel = isPipelineWidget ? 'Sales & Client Pipeline' : 'All Pipelines';

  return (
    <div
      className={`group relative rounded-xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:shadow-xs ${colSpan} flex flex-col justify-between`}
    >
      {/* Header: Title on the left, Pipeline dropdown & Filter icon on the right */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <h3 className="text-sm font-bold text-slate-800">{widget.title}</h3>

        <div className="flex items-center gap-2">
          {/* Pipeline select dropdown */}
          <div className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-2xs cursor-pointer hover:bg-slate-50">
            <span>{pipelineLabel}</span>
            <ChevronDown className="h-3 w-3 text-slate-400" />
          </div>

          {/* Sliders / filter icon */}
          <button
            type="button"
            className="p-1 text-slate-400 hover:text-slate-600 transition"
            title="Options du widget"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </button>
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
      .then((r) => setCatalog(r.items))
      .catch(() => {
        /* silent */
      });
  }, [open]);

  const filtered = search
    ? catalog.filter((m) => {
        const q = search.toLowerCase();
        return (
          m.label.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q) ||
          m.description.toLowerCase().includes(q)
        );
      })
    : catalog;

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
