'use client';

import { useState } from 'react';
import { XCircle, Ban, Trophy } from 'lucide-react';

interface BottomDropZonesProps {
  isDragging: boolean;
  onDropStatus: (status: 'WON' | 'LOST' | 'ABANDONED', opportunityId: string) => void;
}

export function BottomDropZones({ isDragging, onDropStatus }: BottomDropZonesProps) {
  const [activeTarget, setActiveTarget] = useState<'WON' | 'LOST' | 'ABANDONED' | null>(null);

  if (!isDragging) return null;

  const handleDragOver = (e: React.DragEvent, target: 'WON' | 'LOST' | 'ABANDONED') => {
    e.preventDefault();
    e.stopPropagation();
    if (activeTarget !== target) setActiveTarget(target);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveTarget(null);
  };

  const handleDrop = (e: React.DragEvent, target: 'WON' | 'LOST' | 'ABANDONED') => {
    e.preventDefault();
    e.stopPropagation();
    setActiveTarget(null);
    try {
      const dataStr = e.dataTransfer.getData('application/json');
      if (dataStr) {
        const data = JSON.parse(dataStr);
        if (data.id) {
          onDropStatus(target, data.id);
        }
      }
    } catch {
      // Fallback text
      const id = e.dataTransfer.getData('text/plain');
      if (id) {
        onDropStatus(target, id);
      }
    }
  };

  return (
    <div className="fixed bottom-6 left-1/2 z-50 flex w-[94%] max-w-4xl -translate-x-1/2 items-stretch gap-4 rounded-2xl border border-slate-200 bg-white/95 p-3.5 shadow-2xl backdrop-blur-md transition-all animate-in fade-in slide-in-from-bottom-5">
      {/* Zone PERDUE */}
      <div
        onDragOver={(e) => handleDragOver(e, 'LOST')}
        onDragLeave={handleDragLeave}
        onDrop={(e) => handleDrop(e, 'LOST')}
        className={`flex flex-1 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed py-3.5 transition-all ${
          activeTarget === 'LOST'
            ? 'scale-[1.02] border-rose-500 bg-rose-100 text-rose-800 shadow-md ring-2 ring-rose-400'
            : 'border-rose-200 bg-rose-50/70 text-rose-700 hover:border-rose-300 hover:bg-rose-100/60'
        }`}
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-100 text-rose-600">
          <XCircle className="h-5 w-5" />
        </div>
        <div className="text-center">
          <span className="block text-xs font-bold uppercase tracking-wider">Perdue (Lost)</span>
          <span className="text-[11px] text-rose-600/90">Déposer pour classer perdue</span>
        </div>
      </div>

      {/* Zone ABANDONNÉE */}
      <div
        onDragOver={(e) => handleDragOver(e, 'ABANDONED')}
        onDragLeave={handleDragLeave}
        onDrop={(e) => handleDrop(e, 'ABANDONED')}
        className={`flex flex-1 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed py-3.5 transition-all ${
          activeTarget === 'ABANDONED'
            ? 'scale-[1.02] border-slate-600 bg-slate-200 text-slate-900 shadow-md ring-2 ring-slate-400'
            : 'border-slate-300 bg-slate-50/80 text-slate-700 hover:border-slate-400 hover:bg-slate-100/70'
        }`}
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200 text-slate-600">
          <Ban className="h-5 w-5" />
        </div>
        <div className="text-center">
          <span className="block text-xs font-bold uppercase tracking-wider">Abandonnée</span>
          <span className="text-[11px] text-slate-600">Déposer pour abandonner</span>
        </div>
      </div>

      {/* Zone GAGNÉE */}
      <div
        onDragOver={(e) => handleDragOver(e, 'WON')}
        onDragLeave={handleDragLeave}
        onDrop={(e) => handleDrop(e, 'WON')}
        className={`flex flex-1 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed py-3.5 transition-all ${
          activeTarget === 'WON'
            ? 'scale-[1.02] border-emerald-500 bg-emerald-100 text-emerald-900 shadow-md ring-2 ring-emerald-400'
            : 'border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:border-emerald-300 hover:bg-emerald-100/60'
        }`}
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <Trophy className="h-5 w-5" />
        </div>
        <div className="text-center">
          <span className="block text-xs font-bold uppercase tracking-wider text-emerald-800">
            Gagnée (Won)
          </span>
          <span className="text-[11px] text-emerald-700">Déposer pour marquer gagnée 🎉</span>
        </div>
      </div>
    </div>
  );
}
