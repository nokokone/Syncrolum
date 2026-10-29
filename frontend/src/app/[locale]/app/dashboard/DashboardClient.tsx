'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import { WidgetRenderer, type WidgetData } from '@/components/app/widgets/WidgetRenderer';
import { Plus, Pencil, Trash2, X, LayoutDashboard, ChevronDown, Lock, Globe } from 'lucide-react';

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

export function DashboardClient({ welcomeName }: { welcomeName: string }) {
  const [dashboards, setDashboards] = useState<Dashboard[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [current, setCurrent] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [showNewDash, setShowNewDash] = useState(false);
  const [showSwitcher, setShowSwitcher] = useState(false);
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
            body: { name: 'Mon tableau de bord' },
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
    <div className="p-8">
      {/* Header: dashboard switcher + edit controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowSwitcher((v) => !v)}
              className="inline-flex items-center gap-2 rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm font-semibold text-ink-900 shadow-sm hover:bg-ink-50"
            >
              <LayoutDashboard className="h-4 w-4 text-brand-600" />
              {current?.name || 'Tableau de bord'}
              {current?.isPrivate && <Lock className="h-3 w-3 text-ink-400" />}
              <ChevronDown className="h-4 w-4 text-ink-500" />
            </button>
            {showSwitcher && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowSwitcher(false)}
                  aria-hidden
                />
                <div className="absolute left-0 top-12 z-20 w-72 rounded-lg border border-ink-200 bg-white p-2 shadow-xl">
                  <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-ink-500">
                    Vos dashboards
                  </p>
                  <ul className="mt-1 max-h-80 overflow-y-auto">
                    {dashboards.map((d) => (
                      <li key={d.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setCurrentId(d.id);
                            setShowSwitcher(false);
                            setEditing(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-md px-2 py-2 text-left text-sm ${
                            d.id === currentId
                              ? 'bg-brand-50 text-brand-800'
                              : 'text-ink-700 hover:bg-ink-50'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            {d.isPrivate ? (
                              <Lock className="h-3 w-3 text-ink-400" />
                            ) : (
                              <Globe className="h-3 w-3 text-ink-400" />
                            )}
                            <span className="truncate">{d.name}</span>
                          </span>
                          <span className="text-xs text-ink-500">{d._count?.widgets ?? 0}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-2 border-t border-ink-200 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowSwitcher(false);
                        setShowNewDash(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm font-medium text-brand-700 hover:bg-brand-50"
                    >
                      <Plus className="h-4 w-4" />
                      Créer un dashboard
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
          {!editing && (
            <p className="hidden text-sm text-ink-600 sm:block">
              Bienvenue, <strong>{welcomeName}</strong>
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {editing ? (
            <>
              <button type="button" onClick={() => setEditing(false)} className="btn btn-secondary">
                <X className="h-4 w-4" />
                Terminer
              </button>
              <button type="button" onClick={() => setShowPicker(true)} className="btn btn-primary">
                <Plus className="h-4 w-4" />
                Ajouter un widget
              </button>
            </>
          ) : (
            <>
              {current && (
                <button
                  type="button"
                  onClick={() => setDeletingDash(current)}
                  className="btn btn-ghost text-danger hover:bg-danger/10"
                  aria-label="Supprimer ce dashboard"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              <button type="button" onClick={() => setEditing(true)} className="btn btn-secondary">
                <Pencil className="h-4 w-4" />
                Modifier
              </button>
            </>
          )}
        </div>
      </div>

      {/* Widget grid */}
      {loading ? (
        <div className="card mt-6 p-12 text-center text-ink-500">Chargement…</div>
      ) : widgets.length === 0 ? (
        <div className="card mt-10 flex flex-col items-center justify-center p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
            <LayoutDashboard className="h-6 w-6" />
          </div>
          <h2 className="mt-5 text-lg font-semibold text-ink-900">Votre tableau est vide</h2>
          <p className="mt-2 max-w-sm text-sm text-ink-600">
            Ajoutez vos premiers widgets pour suivre les métriques qui comptent pour vous.
          </p>
          <button
            type="button"
            onClick={() => {
              setEditing(true);
              setShowPicker(true);
            }}
            className="btn btn-primary mt-6"
          >
            <Plus className="h-4 w-4" />
            Ajouter un widget
          </button>
        </div>
      ) : (
        <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {widgets.map((w) => (
            <WidgetCard
              key={w.id}
              widget={w}
              editing={editing}
              onRemove={() => handleRemoveWidget(w)}
            />
          ))}
        </div>
      )}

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

function WidgetCard({
  widget,
  editing,
  onRemove,
}: {
  widget: Widget;
  editing: boolean;
  onRemove: () => void;
}) {
  const colSpan =
    widget.width === 1
      ? ''
      : widget.width === 2
        ? 'sm:col-span-2'
        : widget.width === 3
          ? 'sm:col-span-2 lg:col-span-3'
          : 'sm:col-span-2 lg:col-span-4';
  return (
    <div className={`card group relative p-5 ${colSpan}`}>
      {editing && (
        <button
          type="button"
          onClick={onRemove}
          className="absolute right-2 top-2 rounded-md bg-white p-1 text-ink-500 opacity-0 shadow-sm transition-opacity hover:bg-danger/10 hover:text-danger group-hover:opacity-100"
          aria-label="Supprimer ce widget"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      )}
      <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">{widget.title}</p>
      <div className="mt-3">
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
          className="input mb-4"
        />
        {Object.keys(grouped).length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-500">Chargement du catalogue…</p>
        ) : (
          <div className="space-y-5">
            {Object.entries(grouped).map(([cat, items]) => (
              <section key={cat}>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-500">
                  {cat}
                </h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {items.map((m) => (
                    <div
                      key={m.slug}
                      className="rounded-lg border border-ink-200 p-3 transition-colors hover:border-brand-300"
                    >
                      <p className="text-sm font-semibold text-ink-900">{m.label}</p>
                      <p className="mt-0.5 text-xs text-ink-500">{m.description}</p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {m.availableCharts.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => onAdd(m, c)}
                            className="rounded-md border border-ink-200 bg-white px-2 py-1 text-xs font-medium text-ink-700 hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700"
                          >
                            +{' '}
                            {c === 'NUMBER'
                              ? 'Chiffre'
                              : c === 'BAR'
                                ? 'Barres'
                                : c === 'PIE'
                                  ? 'Camembert'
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
    <Modal open={open} onClose={onClose} title="Nouveau dashboard" maxWidth="md">
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-ink-800">Nom du dashboard *</label>
          <input required name="name" placeholder="Ex. Vue commerciale" className="input" />
        </div>
        <label className="flex items-start gap-3 rounded-lg border border-ink-200 bg-ink-50/40 p-3">
          <input
            type="checkbox"
            checked={isPrivate}
            onChange={(e) => setIsPrivate(e.target.checked)}
            className="mt-0.5"
          />
          <div>
            <p className="text-sm font-medium text-ink-900">Dashboard privé</p>
            <p className="mt-0.5 text-xs text-ink-500">
              Seul vous pouvez le voir. Les autres membres de votre équipe ne le verront pas.
            </p>
          </div>
        </label>
        {error && <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn btn-secondary flex-1">
            Annuler
          </button>
          <button type="submit" disabled={saving} className="btn btn-primary flex-1">
            {saving ? 'Création…' : 'Créer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
