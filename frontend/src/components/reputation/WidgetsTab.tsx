'use client';

import { useState } from 'react';
import {
  Code2,
  Monitor,
  Smartphone,
  Sparkles,
  Plus,
  Trash2,
  Check,
  Star,
  Settings,
  Layout,
  Palette,
  FileText,
  Sliders,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { api } from '@/lib/api';

export interface WidgetItem {
  id: string;
  name: string;
  templateKey: 'CLASSIC_BAR' | 'DARK_BAR' | 'GRID_CARDS' | 'CAROUSEL' | 'LIST_FEED';
  isDefault: boolean;
  configJson: Record<string, unknown>;
  createdAt: string;
}

interface ReviewPreview {
  id: string;
  authorName: string;
  authorRole: string | null;
  rating: number;
  body: string;
  createdAt: string;
}

interface Props {
  widgets: WidgetItem[];
  previewReviews: ReviewPreview[];
  loading: boolean;
  onOpenEmbedModal: (widgetId: string, widgetName: string) => void;
  onReload: () => void;
}

export function WidgetsTab({
  widgets,
  previewReviews,
  loading,
  onOpenEmbedModal,
  onReload,
}: Props) {
  const [selectedWidgetId, setSelectedWidgetId] = useState<string>(widgets[0]?.id || '');
  const [viewMode, setViewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [rightTab, setRightTab] = useState<'list' | 'edit' | 'templates'>('edit');
  const [editSubTab, setEditSubTab] = useState<'layout' | 'content' | 'appearance' | 'settings'>(
    'layout',
  );
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);

  const selectedWidget = widgets.find((w) => w.id === selectedWidgetId) || widgets[0];

  // État local du formulaire d'édition
  const [name, setName] = useState(selectedWidget?.name || '');
  const [templateKey, setTemplateKey] = useState(selectedWidget?.templateKey || 'CLASSIC_BAR');
  const [config, setConfig] = useState<Record<string, unknown>>(
    (selectedWidget?.configJson as Record<string, unknown>) || {
      title: 'Ce que nos clients disent de nous',
      subtitle: 'Découvrez les retours authentiques de nos clients',
      minRating: 4,
      maxItems: 6,
      aiSummaryEnabled: true,
      aiSummaryType: 'SHORT',
      aiSummaryPosition: 'TOP',
      isDark: false,
    },
  );

  function handleSelectWidget(w: WidgetItem) {
    setSelectedWidgetId(w.id);
    setName(w.name);
    setTemplateKey(w.templateKey);
    setConfig((w.configJson as Record<string, unknown>) || {});
    setRightTab('edit');
  }

  async function handleSave() {
    if (!selectedWidget) return;
    setSaving(true);
    try {
      await api(`/api/syncrolum/reputation/widgets/${selectedWidget.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          templateKey,
          configJson: config,
        }),
      });
      onReload();
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateWidget(
    template: 'CLASSIC_BAR' | 'DARK_BAR' | 'GRID_CARDS' | 'CAROUSEL' | 'LIST_FEED',
  ) {
    setCreating(true);
    try {
      const titles = {
        CLASSIC_BAR: "Bandeau d'avis classique",
        DARK_BAR: 'Bandeau sombre moderne',
        GRID_CARDS: 'Grille de témoignages',
        CAROUSEL: 'Carrousel dynamique',
        LIST_FEED: "Flux d'avis vertical",
      };
      const res = await api<{ ok: boolean; widget: WidgetItem }>(
        '/api/syncrolum/reputation/widgets',
        {
          method: 'POST',
          body: JSON.stringify({
            name: titles[template],
            templateKey: template,
            configJson: {
              title: titles[template],
              subtitle: 'Avis vérifiés de nos clients',
              minRating: 4,
              maxItems: 8,
              aiSummaryEnabled: true,
              aiSummaryType: 'SHORT',
              aiSummaryPosition: 'TOP',
            },
          }),
        },
      );
      if (res?.widget) {
        onReload();
        handleSelectWidget(res.widget);
      }
    } finally {
      setCreating(false);
    }
  }

  async function handleDeleteWidget(id: string) {
    if (!confirm('Supprimer définitivement ce widget ?')) return;
    await api(`/api/syncrolum/reputation/widgets/${id}`, { method: 'DELETE' });
    onReload();
  }

  const isDark = templateKey === 'DARK_BAR' || Boolean(config.isDark);

  return (
    <div className="space-y-4">
      {/* Grille principale : Aperçu à gauche / Panneau de contrôle à droite */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Colonne GAUCHE : Aperçu Live (7 colonnes) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Barre d'outils aperçu */}
          <div className="flex items-center justify-between bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-900 truncate max-w-[200px]">
                {name || selectedWidget?.name}
              </span>
              <span className="text-[10px] font-semibold bg-teal-50 text-teal-700 px-2 py-0.5 rounded-full border border-teal-100">
                {templateKey}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {/* Bascule Desktop / Mobile */}
              <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('desktop')}
                  className={`p-1.5 rounded-md transition-colors ${
                    viewMode === 'desktop'
                      ? 'bg-white text-teal-700 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="Vue Ordinateur"
                >
                  <Monitor className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('mobile')}
                  className={`p-1.5 rounded-md transition-colors ${
                    viewMode === 'mobile'
                      ? 'bg-white text-teal-700 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="Vue Mobile"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Bouton Obtenir le code </> */}
              {selectedWidget && (
                <button
                  type="button"
                  onClick={() => onOpenEmbedModal(selectedWidget.id, selectedWidget.name)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-sm transition-colors"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  Code d’intégration
                </button>
              )}
            </div>
          </div>

          {/* Cadre de l'aperçu */}
          <div className="bg-slate-100 rounded-2xl p-4 sm:p-6 flex justify-center border border-slate-200 min-h-[500px]">
            <div
              className={`transition-all duration-300 w-full overflow-hidden rounded-2xl border shadow-lg ${
                viewMode === 'mobile' ? 'max-w-[360px]' : 'max-w-full'
              } ${isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'}`}
            >
              {/* Contenu de la prévisualisation */}
              <div className="p-4 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b pb-3 border-slate-100 dark:border-slate-800">
                  <div>
                    <h3 className="text-base sm:text-lg font-bold">
                      {(config.title as string) || 'Ce que nos clients disent de nous'}
                    </h3>
                    {(config.subtitle as string) && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {config.subtitle as string}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 self-start">
                    <div className="flex text-amber-500">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} className="w-3 h-3 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    <span className="text-xs font-bold">4.9 / 5</span>
                  </div>
                </div>

                {/* Résumé IA si activé */}
                {Boolean(config.aiSummaryEnabled) && (
                  <div className="rounded-xl border border-teal-200 bg-teal-50/70 dark:bg-teal-950/40 dark:border-teal-900 p-3.5 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-teal-800 dark:text-teal-300">
                      <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                      Résumé IA des retours clients
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300">
                      Excellence globale : nos clients soulignent la réactivité des équipes et la
                      grande fiabilité de nos prestations.
                    </p>
                  </div>
                )}

                {/* Avis mockés ou réels */}
                <div
                  className={`gap-3 ${
                    templateKey === 'GRID_CARDS'
                      ? 'grid grid-cols-1 sm:grid-cols-2'
                      : templateKey === 'CAROUSEL'
                        ? 'flex overflow-x-auto pb-2 snap-x'
                        : 'space-y-2.5'
                  }`}
                >
                  {(previewReviews.length > 0
                    ? previewReviews.slice(0, (config.maxItems as number) || 4)
                    : [
                        {
                          id: '1',
                          authorName: 'Alexandre Martin',
                          authorRole: 'Directeur Général',
                          rating: 5,
                          body: 'Service exceptionnel ! L’intégration s’est faite en un temps record.',
                          createdAt: new Date().toISOString(),
                        },
                        {
                          id: '2',
                          authorName: 'Émilie Roux',
                          authorRole: 'Responsable Client',
                          rating: 5,
                          body: 'Nos taux de conversion ont progressé de 28% dès la première semaine.',
                          createdAt: new Date().toISOString(),
                        },
                      ]
                  ).map((r) => (
                    <div
                      key={r.id}
                      className={`p-3.5 rounded-xl border ${
                        templateKey === 'CAROUSEL' ? 'min-w-[260px] snap-start' : ''
                      } ${
                        isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50/80 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-semibold text-xs">{r.authorName}</span>
                        <div className="flex text-amber-500">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3 h-3 ${
                                i < r.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 italic">
                        "{r.body}"
                      </p>
                    </div>
                  ))}
                </div>

                <div className="pt-2 text-center text-[10px] text-slate-400">
                  Propulsé par <span className="font-semibold text-teal-600">Syncrolum</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Colonne DROITE : Panneau de Configuration (5 colonnes) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Onglets supérieurs du panneau droit */}
          <div className="flex border-b border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setRightTab('edit')}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors ${
                rightTab === 'edit'
                  ? 'bg-white text-teal-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Éditeur du widget
            </button>
            <button
              type="button"
              onClick={() => setRightTab('list')}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors ${
                rightTab === 'list'
                  ? 'bg-white text-teal-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mes widgets ({widgets.length})
            </button>
            <button
              type="button"
              onClick={() => setRightTab('templates')}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors ${
                rightTab === 'templates'
                  ? 'bg-white text-teal-800 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Modèles (5)
            </button>
          </div>

          <div className="p-5">
            {rightTab === 'edit' && (
              <div className="space-y-5">
                {/* 4 sous-onglets d'édition */}
                <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-xl text-center">
                  {[
                    { id: 'layout', label: 'Mise en page', icon: Layout },
                    { id: 'content', label: 'Contenu', icon: FileText },
                    { id: 'appearance', label: 'Apparence', icon: Palette },
                    { id: 'settings', label: 'Réglages', icon: Settings },
                  ].map((sub) => {
                    const Icon = sub.icon;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setEditSubTab(sub.id as typeof editSubTab)}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-all ${
                          editSubTab === sub.id
                            ? 'bg-white text-teal-700 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Icon className="w-3 h-3" />
                        <span className="hidden sm:inline">{sub.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Sous-onglet 1 : Mise en page */}
                {editSubTab === 'layout' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                        Disposition visuelle
                      </label>
                      <select
                        value={templateKey}
                        onChange={(e) =>
                          setTemplateKey(e.target.value as WidgetItem['templateKey'])
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                      >
                        <option value="CLASSIC_BAR">Bandeau classique (Classic Bar)</option>
                        <option value="DARK_BAR">Bandeau sombre moderne (Dark Bar)</option>
                        <option value="GRID_CARDS">Grille de témoignages (Grid Cards)</option>
                        <option value="CAROUSEL">Carrousel dynamique (Carousel)</option>
                        <option value="LIST_FEED">Flux vertical (List Feed)</option>
                      </select>
                    </div>

                    {/* Bloc Résumé IA */}
                    <div className="p-4 rounded-xl border border-teal-200 bg-teal-50/50 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-teal-600" />
                          <span className="text-xs font-bold text-teal-900">
                            Afficher le Résumé IA
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          checked={Boolean(config.aiSummaryEnabled)}
                          onChange={(e) =>
                            setConfig({ ...config, aiSummaryEnabled: e.target.checked })
                          }
                          className="w-4 h-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500"
                        />
                      </div>

                      {Boolean(config.aiSummaryEnabled) && (
                        <div className="space-y-3 pt-2 border-t border-teal-100">
                          <div>
                            <label className="block text-[11px] font-semibold text-teal-900 mb-1">
                              Format du résumé
                            </label>
                            <div className="grid grid-cols-3 gap-1">
                              {[
                                { id: 'SHORT', label: 'Court' },
                                { id: 'DETAILED', label: 'Détaillé' },
                                { id: 'ACTION_POINTS', label: 'Points clés' },
                              ].map((f) => (
                                <button
                                  key={f.id}
                                  type="button"
                                  onClick={() => setConfig({ ...config, aiSummaryType: f.id })}
                                  className={`py-1 text-[11px] font-semibold rounded-md transition-colors ${
                                    config.aiSummaryType === f.id
                                      ? 'bg-teal-600 text-white'
                                      : 'bg-white border border-teal-200 text-teal-800'
                                  }`}
                                >
                                  {f.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-teal-900 mb-1">
                              Position dans le widget
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                              {['TOP', 'BOTTOM'].map((pos) => (
                                <button
                                  key={pos}
                                  type="button"
                                  onClick={() => setConfig({ ...config, aiSummaryPosition: pos })}
                                  className={`py-1 text-[11px] font-semibold rounded-md transition-colors ${
                                    config.aiSummaryPosition === pos
                                      ? 'bg-teal-600 text-white'
                                      : 'bg-white border border-teal-200 text-teal-800'
                                  }`}
                                >
                                  {pos === 'TOP' ? 'En haut' : 'En bas'}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                        Nombre maximum d'avis affichés : {String(config.maxItems || 6)}
                      </label>
                      <input
                        type="range"
                        min="2"
                        max="20"
                        value={Number(config.maxItems) || 6}
                        onChange={(e) =>
                          setConfig({ ...config, maxItems: parseInt(e.target.value, 10) })
                        }
                        className="w-full accent-teal-600"
                      />
                    </div>
                  </div>
                )}

                {/* Sous-onglet 2 : Contenu */}
                {editSubTab === 'content' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                        Titre principal
                      </label>
                      <input
                        type="text"
                        value={String(config.title || '')}
                        onChange={(e) => setConfig({ ...config, title: e.target.value })}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                        Sous-titre / Description
                      </label>
                      <input
                        type="text"
                        value={String(config.subtitle || '')}
                        onChange={(e) => setConfig({ ...config, subtitle: e.target.value })}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                        Note minimale pour publication
                      </label>
                      <select
                        value={Number(config.minRating) || 4}
                        onChange={(e) =>
                          setConfig({ ...config, minRating: parseInt(e.target.value, 10) })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                      >
                        <option value="5">5 étoiles uniquement ★★★★★</option>
                        <option value="4">4 étoiles et plus ★★★★☆ (Recommandé)</option>
                        <option value="3">3 étoiles et plus ★★★☆☆</option>
                        <option value="1">Tous les avis (1 étoile et plus)</option>
                      </select>
                    </div>
                  </div>
                )}

                {/* Sous-onglet 3 : Apparence */}
                {editSubTab === 'appearance' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                        Thème de couleurs
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setConfig({ ...config, isDark: false })}
                          className={`p-3 rounded-xl border text-center font-semibold text-xs transition-all ${
                            !config.isDark
                              ? 'border-teal-600 bg-teal-50/50 text-teal-800'
                              : 'border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          Clair (White & Slate)
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfig({ ...config, isDark: true })}
                          className={`p-3 rounded-xl border text-center font-semibold text-xs transition-all ${
                            config.isDark
                              ? 'border-teal-600 bg-slate-900 text-white'
                              : 'border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          Sombre (Dark Mode)
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                        Couleur d'accentuation (Boutons, badges)
                      </label>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-teal-600 border border-slate-300 flex-shrink-0" />
                        <span className="text-xs font-mono text-slate-600">
                          #0d9488 (Teal Syncrolum)
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Sous-onglet 4 : Réglages */}
                {editSubTab === 'settings' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                        Nom interne du widget *
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                      />
                    </div>

                    {selectedWidget && (
                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                        <span className="text-xs text-rose-600 font-medium">Zone de danger</span>
                        <button
                          type="button"
                          onClick={() => void handleDeleteWidget(selectedWidget.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 px-2.5 py-1.5 rounded-lg border border-rose-200 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Supprimer le widget
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Bouton d'enregistrement */}
                <div className="pt-4 border-t border-slate-200 flex justify-end">
                  <button
                    type="button"
                    onClick={() => void handleSave()}
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold rounded-lg bg-teal-600 hover:bg-teal-700 text-white shadow-sm transition-colors disabled:opacity-50"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Enregistrement...
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Enregistrer les modifications
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {rightTab === 'list' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Vos widgets configurés
                  </span>
                  <button
                    type="button"
                    onClick={() => setRightTab('templates')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Créer nouveau
                  </button>
                </div>

                {widgets.map((w) => (
                  <div
                    key={w.id}
                    onClick={() => handleSelectWidget(w)}
                    className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                      selectedWidgetId === w.id
                        ? 'border-teal-600 bg-teal-50/60 ring-1 ring-teal-600'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-xs text-slate-900">{w.name}</div>
                      <div className="text-[10px] text-slate-500 mt-0.5">{w.templateKey}</div>
                    </div>
                    {selectedWidgetId === w.id && (
                      <span className="text-[10px] font-bold text-teal-700 bg-teal-100 px-2 py-0.5 rounded-full">
                        Actif
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            {rightTab === 'templates' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-600 mb-2">
                  Sélectionnez un modèle pour créer instantanément un nouveau widget personnalisé :
                </p>

                {[
                  {
                    key: 'CLASSIC_BAR',
                    title: "Bandeau d'avis classique",
                    desc: 'Idéal en pied de page ou sur la page d’accueil.',
                  },
                  {
                    key: 'GRID_CARDS',
                    title: 'Grille de témoignages',
                    desc: 'Présentation sous forme de cartes aérées pour pages tarifs.',
                  },
                  {
                    key: 'CAROUSEL',
                    title: 'Carrousel dynamique',
                    desc: 'Défilement horizontal fluide avec étoiles dorées.',
                  },
                  {
                    key: 'DARK_BAR',
                    title: 'Bandeau sombre moderne',
                    desc: 'Style élégant pour thèmes sombres et produits tech.',
                  },
                  {
                    key: 'LIST_FEED',
                    title: "Flux d'avis vertical",
                    desc: 'Présentation chronologique complète avec réponses du dirigeant.',
                  },
                ].map((tpl) => (
                  <div
                    key={tpl.key}
                    className="p-3.5 rounded-xl border border-slate-200 hover:border-teal-500 bg-white hover:shadow-sm transition-all flex items-center justify-between"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">{tpl.title}</div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{tpl.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCreateWidget(tpl.key as WidgetItem['templateKey'])}
                      disabled={creating}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white transition-colors"
                    >
                      Utiliser
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
