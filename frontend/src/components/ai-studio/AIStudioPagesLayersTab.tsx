'use client';

import { useState } from 'react';
import {
  Layers,
  FileText,
  Plus,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  Settings2,
  Globe,
  ChevronRight,
  Eye,
  Check,
  Search,
} from 'lucide-react';
import type { SectionBlock } from '@/lib/ai-studio/creation-engine/schema';

export function AIStudioPagesLayersTab({
  pages,
  activePageSlug,
  onSelectPage,
  onAddPage,
  onDeletePage,
  onOpenSeoSettings,
  sections,
  selectedNodeId,
  onSelectNode,
  onMoveSection,
  onDuplicateSection,
  onDeleteSection,
}: {
  pages: Array<{ id: string; title: string; slug: string; path?: string; isHomePage: boolean }>;
  activePageSlug: string;
  onSelectPage: (slug: string) => void;
  onAddPage: () => void;
  onDeletePage: (pageId: string) => void;
  onOpenSeoSettings: (page: any) => void;
  sections: SectionBlock[];
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
  onMoveSection: (fromIndex: number, toIndex: number) => void;
  onDuplicateSection: (sectionId: string) => void;
  onDeleteSection: (sectionId: string) => void;
}) {
  const [activeSubTab, setActiveSubTab] = useState<'PAGES' | 'LAYERS'>('PAGES');
  const [filterText, setFilterText] = useState('');

  const activePage = pages.find((p) => p.slug === activePageSlug) || pages[0];

  const filteredSections = sections.filter((s) => {
    if (!filterText.trim()) return true;
    const q = filterText.toLowerCase();
    return (
      s.type.toLowerCase().includes(q) ||
      (s.title || '').toLowerCase().includes(q) ||
      (s.tagline || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Sub-tabs: Pages vs Calques de la page active */}
      <div className="flex border-b border-slate-200 bg-slate-50 p-1">
        <button
          type="button"
          onClick={() => setActiveSubTab('PAGES')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-bold rounded-lg transition-all ${
            activeSubTab === 'PAGES'
              ? 'bg-white text-teal-800 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileText className="h-3.5 w-3.5 text-teal-600" />
          <span>Pages ({pages.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('LAYERS')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-bold rounded-lg transition-all ${
            activeSubTab === 'LAYERS'
              ? 'bg-white text-teal-800 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Layers className="h-3.5 w-3.5 text-teal-600" />
          <span>Calques ({sections.length})</span>
        </button>
      </div>

      {/* ─── ONGLET 1 : ARBORESCENCE DES PAGES ─── */}
      {activeSubTab === 'PAGES' && (
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="p-3 border-b border-slate-100 flex items-center justify-between bg-white">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Structure du projet
            </span>
            <button
              type="button"
              onClick={onAddPage}
              className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-2.5 py-1 text-xs font-bold text-white shadow-2xs hover:bg-teal-700 transition"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Page</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-thin">
            {pages.map((p) => {
              const isSelected = p.slug === activePageSlug;
              const pathDisplay = p.path || (p.isHomePage ? '/' : `/${p.slug}`);

              return (
                <div
                  key={p.id}
                  onClick={() => onSelectPage(p.slug)}
                  className={`group flex items-center justify-between rounded-xl border p-2.5 cursor-pointer transition-all ${
                    isSelected
                      ? 'border-teal-400 bg-teal-50/60 ring-1 ring-teal-200'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/80'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                        isSelected ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Globe className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-900 truncate">
                          {p.title}
                        </span>
                        {p.isHomePage && (
                          <span className="rounded bg-teal-100 text-teal-800 px-1.5 py-0.2 text-[9px] font-bold">
                            Accueil
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[10px] text-slate-400 truncate block">
                        {pathDisplay}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0 opacity-80 group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenSeoSettings(p);
                      }}
                      title="Paramètres & SEO de la page"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition"
                    >
                      <Settings2 className="h-3.5 w-3.5" />
                    </button>

                    {pages.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`Supprimer définitivement la page « ${p.title} » ?`)) {
                            onDeletePage(p.id);
                          }
                        }}
                        title="Supprimer cette page"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-100 hover:text-rose-600 transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ─── ONGLET 2 : ARBRE DES CALQUES / SECTIONS DE LA PAGE ─── */}
      {activeSubTab === 'LAYERS' && (
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="p-3 border-b border-slate-100 space-y-2 bg-white">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Sections de « {activePage?.title || 'Page'} »
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                {sections.length} bloc(s)
              </span>
            </div>
            {/* Champ de recherche rapide */}
            <div className="relative">
              <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Filtrer les blocs..."
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1 pl-8 pr-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-thin">
            {filteredSections.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                Aucune section ne correspond à votre recherche.
              </div>
            ) : (
              filteredSections.map((sec, idx) => {
                const isSelected = selectedNodeId === sec.id;

                return (
                  <div
                    key={sec.id}
                    onClick={() => onSelectNode(sec.id)}
                    className={`group flex items-center justify-between rounded-xl border p-2.5 cursor-pointer transition-all ${
                      isSelected
                        ? 'border-teal-500 bg-teal-50 ring-1 ring-teal-300'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-600">
                          {sec.type}
                        </span>
                        <h4 className="text-xs font-bold text-slate-900 truncate">
                          {sec.title || sec.type.toUpperCase()}
                        </h4>
                      </div>
                      {sec.tagline && (
                        <p className="text-[10px] text-slate-400 truncate mt-0.5">
                          {sec.tagline}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0 opacity-80 group-hover:opacity-100">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={(e) => {
                          e.stopPropagation();
                          onMoveSection(idx, idx - 1);
                        }}
                        title="Monter"
                        className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 disabled:opacity-30 transition"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>

                      <button
                        type="button"
                        disabled={idx === sections.length - 1}
                        onClick={(e) => {
                          e.stopPropagation();
                          onMoveSection(idx, idx + 1);
                        }}
                        title="Descendre"
                        className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 disabled:opacity-30 transition"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDuplicateSection(sec.id);
                        }}
                        title="Dupliquer"
                        className="rounded p-1 text-slate-400 hover:bg-teal-100 hover:text-teal-700 transition"
                      >
                        <Copy className="h-3 w-3" />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteSection(sec.id);
                        }}
                        title="Supprimer"
                        className="rounded p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-600 transition"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
