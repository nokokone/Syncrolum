'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Search,
  Filter,
  Eye,
  Copy,
  Layers,
  Sparkles,
  CheckCircle2,
  Loader2,
  X,
  Globe2,
  Mail,
  Share2,
  CheckSquare,
  BarChart,
  FolderGit2,
} from 'lucide-react';

const ASSET_TABS = [
  { key: 'FUNNEL', label: 'Tunnels', icon: Layers },
  { key: 'WEBSITE', label: 'Sites web', icon: Globe2 },
  { key: 'EMAIL', label: 'Emails', icon: Mail },
  { key: 'SOCIAL_PLANNER', label: 'Planificateur social', icon: Share2 },
  { key: 'FORM', label: 'Formulaires', icon: CheckSquare },
  { key: 'SURVEY', label: 'Sondages', icon: BarChart },
];

interface TemplateItem {
  id: string;
  agencyId: string | null;
  assetType: string;
  title: string;
  category: string;
  subType: string | null;
  thumbnailUrl: string | null;
  status: 'PUBLISHED' | 'DRAFT';
  payload: any;
  createdAt: string;
}

export function TemplateLibraryClient({ locale }: { locale: string }) {
  const [selectedAssetType, setSelectedAssetType] = useState('FUNNEL');
  const [scope, setScope] = useState<'ALL' | 'MINE'>('ALL');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [countsByType, setCountsByType] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [previewItem, setPreviewItem] = useState<TemplateItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchTemplates();
  }, [selectedAssetType, scope, search, selectedCategory]);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        assetType: selectedAssetType,
        scope,
      });
      if (selectedCategory !== 'ALL') params.set('category', selectedCategory);
      if (search.trim()) params.set('search', search.trim());

      const res = await fetch(`/api/syncrolum/agency/templates?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setTemplates(json.templates || []);
        if (json.countByType) {
          setCountsByType(json.countByType);
        }
      }
    } catch (err) {
      console.error('Failed to load templates:', err);
    } finally {
      setLoading(false);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleUseTemplate = (template: TemplateItem) => {
    showToast(`Modèle "${template.title}" copié et prêt à être déployé dans votre sous-compte !`);
    setPreviewItem(null);
  };

  // Extract available categories
  const categories = Array.from(new Set(templates.map((t) => t.category))).filter(Boolean);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-900 shadow-xl transition animate-in fade-in slide-in-from-bottom-5">
          <CheckCircle2 className="h-5 w-5 text-teal-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-5">
        <div className="flex items-center gap-3">
          <Link
            href={`/${locale}/agency/dashboard`}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider">
                Admin
              </span>
              <span className="text-xs text-slate-400">•</span>
              <span className="text-xs font-medium text-slate-500">Bibliothèque Globale</span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl mt-0.5">
              Bibliothèque de modèles
            </h1>
          </div>
        </div>

        {/* Scope Toggle: All vs Mine */}
        <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setScope('ALL')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              scope === 'ALL'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tous les modèles
          </button>
          <button
            type="button"
            onClick={() => setScope('MINE')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              scope === 'MINE'
                ? 'bg-white text-teal-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Mes modèles
          </button>
        </div>
      </div>

      {/* Asset Type Tabs Bar */}
      <div className="mb-8 border-b border-slate-200 overflow-x-auto">
        <div className="flex gap-2 min-w-max pb-1">
          {ASSET_TABS.map((tab) => {
            const Icon = tab.icon;
            const isSelected = selectedAssetType === tab.key;
            const count = countsByType[tab.key] ?? 0;

            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setSelectedAssetType(tab.key);
                  setSelectedCategory('ALL');
                }}
                className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-bold transition ${
                  isSelected
                    ? 'border-teal-600 text-teal-800 bg-teal-50/40 rounded-t-lg'
                    : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50 rounded-t-lg'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                    isSelected ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Grid: Filters (Left) + Template Cards Grid (Right) */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Filter Column (3 Cols) */}
        <div className="lg:col-span-3 space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Catégories ({selectedAssetType})
            </h3>

            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setSelectedCategory('ALL')}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-xs font-medium text-left transition ${
                  selectedCategory === 'ALL'
                    ? 'bg-teal-50 text-teal-800 font-bold border-l-2 border-teal-600'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>Toutes les catégories</span>
              </button>

              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-xs font-medium text-left transition ${
                    selectedCategory === cat
                      ? 'bg-teal-50 text-teal-800 font-bold border-l-2 border-teal-600'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate">{cat}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Templates Grid Column (9 Cols) */}
        <div className="lg:col-span-9 space-y-6">
          {/* Search bar */}
          <div className="flex items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un modèle..."
                className="w-full rounded-xl border border-slate-300 bg-white pl-9.5 pr-4 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
              />
            </div>

            <span className="text-xs text-slate-500 font-medium">
              {templates.length} modèle{templates.length > 1 ? 's' : ''}
            </span>
          </div>

          {/* Cards Grid */}
          {loading ? (
            <div className="flex h-72 items-center justify-center">
              <div className="flex flex-col items-center gap-2">
                <Loader2 className="h-7 w-7 animate-spin text-teal-600" />
                <p className="text-xs text-slate-500 font-medium">Chargement des modèles...</p>
              </div>
            </div>
          ) : templates.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-xs">
              <FolderGit2 className="mx-auto h-12 w-12 text-slate-300" />
              <h3 className="mt-3 text-sm font-bold text-slate-900">Aucun modèle disponible</h3>
              <p className="mt-1 text-xs text-slate-500">
                Aucun modèle ne correspond aux filtres sélectionnés.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {templates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="group flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:border-teal-400 hover:shadow-md"
                >
                  {/* Thumbnail Container */}
                  <div className="relative aspect-video w-full overflow-hidden bg-slate-100">
                    {tpl.thumbnailUrl ? (
                      <img
                        src={tpl.thumbnailUrl}
                        alt={tpl.title}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-slate-900 text-white font-bold text-xs">
                        {tpl.assetType}
                      </div>
                    )}

                    {/* Status Badge */}
                    <div className="absolute top-2.5 left-2.5">
                      {tpl.status === 'DRAFT' ? (
                        <span className="rounded-full bg-slate-900/80 backdrop-blur-xs px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                          Brouillon
                        </span>
                      ) : (
                        <span className="rounded-full bg-teal-600/90 backdrop-blur-xs px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                          Publié
                        </span>
                      )}
                    </div>

                    {/* Quick Preview Eye Button */}
                    <button
                      type="button"
                      onClick={() => setPreviewItem(tpl)}
                      className="absolute bottom-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-lg bg-white/90 text-slate-800 shadow-md backdrop-blur-xs opacity-0 group-hover:opacity-100 transition hover:bg-white"
                      title="Prévisualiser le modèle"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Body Content */}
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                        {tpl.category}
                      </span>
                      <h4 className="mt-1 text-sm font-bold text-slate-900 line-clamp-1 group-hover:text-teal-700 transition">
                        {tpl.title}
                      </h4>
                      {tpl.subType && (
                        <p className="text-[11px] text-slate-400 mt-0.5">{tpl.subType}</p>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setPreviewItem(tpl)}
                        className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                      >
                        Aperçu
                      </button>

                      <button
                        type="button"
                        onClick={() => handleUseTemplate(tpl)}
                        className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-700 transition shadow-2xs"
                      >
                        <Copy className="h-3 w-3" />
                        Utiliser
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-3xl rounded-2xl bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95">
            <button
              type="button"
              onClick={() => setPreviewItem(null)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-4">
              <span className="inline-flex items-center rounded-full bg-teal-50 px-2 py-0.5 text-xs font-bold text-teal-800">
                {previewItem.category} • {previewItem.assetType}
              </span>
              <h3 className="mt-1 text-lg font-bold text-slate-900">{previewItem.title}</h3>
            </div>

            <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-900 border border-slate-200">
              {previewItem.thumbnailUrl ? (
                <img
                  src={previewItem.thumbnailUrl}
                  alt={previewItem.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-slate-400 text-sm">
                  Aperçu interactif
                </div>
              )}
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
              <span className="text-xs text-slate-400">
                Statut : <strong className="text-slate-700">{previewItem.status}</strong>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Fermer
                </button>
                <button
                  type="button"
                  onClick={() => handleUseTemplate(previewItem)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-5 py-2 text-xs font-bold text-white hover:bg-teal-700 transition"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Utiliser ce modèle
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
