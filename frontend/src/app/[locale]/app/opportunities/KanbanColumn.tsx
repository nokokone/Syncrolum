'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { OpportunityCard, type OpportunityItem } from './OpportunityCard';

interface StageWithStats {
  id: string;
  name: string;
  color: string;
  position: number;
  count?: number;
  totalValue?: number;
}

interface KanbanColumnProps {
  stage: StageWithStats;
  opportunities: OpportunityItem[];
  onDropCard: (targetStageId: string, opportunityId: string) => void;
  onDragStartCard: (e: React.DragEvent, opp: OpportunityItem) => void;
  onDragEndCard: (e: React.DragEvent) => void;
  onCardClick: (opp: OpportunityItem) => void;
  onQuickAdd: (stageId: string) => void;
}

export function KanbanColumn({
  stage,
  opportunities,
  onDropCard,
  onDragStartCard,
  onDragEndCard,
  onCardClick,
  onQuickAdd,
}: KanbanColumnProps) {
  const [isDragOver, setIsDragOver] = useState(false);

  const formatCurrency = (val?: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XOF',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    try {
      const dataStr = e.dataTransfer.getData('application/json');
      if (dataStr) {
        const data = JSON.parse(dataStr);
        if (data.id) {
          onDropCard(stage.id, data.id);
          return;
        }
      }
    } catch {
      // Fallback
    }

    const id = e.dataTransfer.getData('text/plain');
    if (id) {
      onDropCard(stage.id, id);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`flex w-80 shrink-0 flex-col rounded-2xl border bg-slate-50/80 p-3 transition-colors ${
        isDragOver ? 'border-teal-500 bg-teal-50/40 ring-2 ring-teal-400/20' : 'border-slate-200'
      }`}
    >
      {/* Top indicator color bar */}
      <div
        className="h-1.5 w-full rounded-full mb-3"
        style={{ backgroundColor: stage.color || '#0d9488' }}
      />

      {/* Header : Nom de l'étape + Compteur + Montant */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-bold text-slate-800">{stage.name}</h3>
          <span className="flex h-5 items-center justify-center rounded-full bg-slate-200/80 px-2 text-xs font-semibold text-slate-700">
            {opportunities.length}
          </span>
        </div>
        <button
          onClick={() => onQuickAdd(stage.id)}
          title="Ajouter dans cette étape"
          className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-white hover:text-teal-700 hover:shadow-xs transition-all"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {/* Montant total cumulé de l'étape */}
      <div className="py-2 text-xs font-medium text-slate-500">
        Total :{' '}
        <span className="font-semibold text-slate-800">{formatCurrency(stage.totalValue)}</span>
      </div>

      {/* Liste des cartes d'opportunités */}
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto min-h-[300px] max-h-[calc(100vh-280px)] pr-0.5">
        {opportunities.map((opp) => (
          <OpportunityCard
            key={opp.id}
            opportunity={opp}
            onDragStart={onDragStartCard}
            onDragEnd={onDragEndCard}
            onClick={onCardClick}
          />
        ))}

        {opportunities.length === 0 && (
          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
            <span>Aucune opportunité</span>
            <button
              onClick={() => onQuickAdd(stage.id)}
              className="mt-2 text-xs font-medium text-teal-700 hover:underline"
            >
              + Ajouter une opportunité
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
