'use client';

import { useState } from 'react';
import {
  Sparkles,
  Grid,
  Video,
  MessageSquare,
  DollarSign,
  HelpCircle,
  CheckSquare,
  Megaphone,
  TrendingUp,
  Code,
  Plus,
  Search,
  Layers,
} from 'lucide-react';
import { BLOCKS_CATALOG, type BlockTemplate, createSectionFromTemplate } from '@/lib/ai-studio/visual-builder/blocks-library';
import type { SectionBlock } from '@/lib/ai-studio/creation-engine/schema';

const ICON_MAP: Record<string, any> = {
  Sparkles,
  Grid,
  Video,
  MessageSquare,
  DollarSign,
  HelpCircle,
  CheckSquare,
  Megaphone,
  TrendingUp,
  Code,
};

export function AIStudioBlocksLibraryTab({
  onInsertBlock,
}: {
  onInsertBlock: (newSection: SectionBlock) => void;
}) {
  const [filterCategory, setFilterCategory] = useState<'ALL' | 'SECTIONS' | 'ELEMENTS'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = BLOCKS_CATALOG.filter((b) => {
    if (filterCategory !== 'ALL' && b.category !== filterCategory) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return b.title.toLowerCase().includes(q) || b.description.toLowerCase().includes(q);
  });

  function handleAdd(template: BlockTemplate) {
    const block = createSectionFromTemplate(template);
    onInsertBlock(block);
  }

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Header & Filter Controls */}
      <div className="p-3 border-b border-slate-200 bg-slate-50 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-900">Bibliothèque de Blocs</span>
          <span className="text-[10px] text-teal-700 font-bold bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
            1-Clic Insert
          </span>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Rechercher un bloc..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white py-1 pl-8 pr-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          />
        </div>

        {/* Category Pills */}
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setFilterCategory('ALL')}
            className={`flex-1 py-1 text-[10px] font-bold rounded-md transition-all ${
              filterCategory === 'ALL'
                ? 'bg-teal-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            Tous ({BLOCKS_CATALOG.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterCategory('SECTIONS')}
            className={`flex-1 py-1 text-[10px] font-bold rounded-md transition-all ${
              filterCategory === 'SECTIONS'
                ? 'bg-teal-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            Sections
          </button>
          <button
            type="button"
            onClick={() => setFilterCategory('ELEMENTS')}
            className={`flex-1 py-1 text-[10px] font-bold rounded-md transition-all ${
              filterCategory === 'ELEMENTS'
                ? 'bg-teal-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            Éléments
          </button>
        </div>
      </div>

      {/* Grid of Available Blocks */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 scrollbar-thin">
        {filtered.map((item, idx) => {
          const IconComp = ICON_MAP[item.icon] || Layers;

          return (
            <div
              key={idx}
              className="group flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3 hover:border-teal-400 hover:bg-teal-50/30 transition-all shadow-2xs"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 group-hover:bg-teal-600 group-hover:text-white transition">
                <IconComp className="h-4 w-4" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 group-hover:text-teal-900 transition">
                    {item.title}
                  </h4>
                  <span className="text-[9px] font-bold uppercase text-slate-400">
                    {item.category === 'SECTIONS' ? 'Section' : 'Élément'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                  {item.description}
                </p>

                <button
                  type="button"
                  onClick={() => handleAdd(item)}
                  className="mt-2 inline-flex items-center gap-1 rounded-lg bg-teal-600 px-2.5 py-1 text-[10px] font-bold text-white shadow-2xs hover:bg-teal-700 active:scale-[0.98] transition"
                >
                  <Plus className="h-3 w-3" />
                  <span>Insérer dans la page</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
