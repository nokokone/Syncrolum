/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState } from 'react';
import {
  Workflow,
  Layers,
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Play,
  Pause,
  Filter,
  Search,
  ChevronDown,
  Sparkles,
  ArrowRight,
  TrendingDown,
  Building2,
  FileText,
} from 'lucide-react';
import type { AutomationSequence } from '@/types/part6';
import { MOCK_AUTOMATION_SEQUENCES } from '@/lib/part6/mock-data';

export function WorkflowWaterfallTelemetry() {
  const [sequences, setSequences] = useState<AutomationSequence[]>(MOCK_AUTOMATION_SEQUENCES);
  const [selectedSeqId, setSelectedSeqId] = useState<string>(
    MOCK_AUTOMATION_SEQUENCES[0]?.id || 'seq_1',
  );
  const [viewStyle, setViewStyle] = useState<'WATERFALL' | 'TABLE'>('WATERFALL');

  const fallbackSeq: AutomationSequence = MOCK_AUTOMATION_SEQUENCES[0] ?? {
    id: 'seq_1',
    sequenceRef: 'SEQ-CARDIO-2024-07',
    title: 'Séquence par défaut',
    category: 'Santé',
    activeLeadsCount: 0,
    completedLeadsCount: 0,
    conversionRatePct: 0,
    triggersLabel: 'Déclencheur',
    stepsCount: 0,
    status: 'ACTIVE',
    stages: [],
  };

  const activeSeq: AutomationSequence =
    sequences.find((s) => s.id === selectedSeqId) ?? fallbackSeq;

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      {/* 1. EN-TÊTE DU WORKFLOW WATERFALL */}
      <div className="bg-white border border-border-subtle rounded-xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-primary px-2.5 py-0.5 bg-primary-surface rounded-full">
              Séquences Automatisées & Télémétrie Waterfall
            </span>
            <span className="text-xs font-mono text-text-tertiary">{activeSeq.sequenceRef}</span>
          </div>
          <h1 className="text-xl font-bold text-text-primary mt-1">{activeSeq.title}</h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Catégorie : {activeSeq.category} · Déclencheur : {activeSeq.triggersLabel}
          </p>
        </div>

        {/* Bascule Vue Waterfall vs Tableau Détaillé */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-border-subtle">
            <button
              type="button"
              onClick={() => setViewStyle('WATERFALL')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 ${
                viewStyle === 'WATERFALL'
                  ? 'bg-white text-primary shadow-sm'
                  : 'text-text-secondary'
              }`}
            >
              <TrendingDown className="w-3.5 h-3.5" />
              Flux Waterfall (Déperditions)
            </button>
            <button
              type="button"
              onClick={() => setViewStyle('TABLE')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 ${
                viewStyle === 'TABLE' ? 'bg-white text-primary shadow-sm' : 'text-text-secondary'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Étapes de la Séquence
            </button>
          </div>
        </div>
      </div>

      {/* 2. CATALOGUE DES 6 SÉQUENCES MÉTIER */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {sequences.map((seq) => {
          const isSelected = seq.id === activeSeq.id;
          return (
            <button
              key={seq.id}
              type="button"
              onClick={() => setSelectedSeqId(seq.id)}
              className={`p-3 rounded-xl border text-left transition-all ${
                isSelected
                  ? 'border-primary bg-primary-surface/40 shadow-sm ring-1 ring-primary'
                  : 'border-border-subtle bg-white hover:bg-slate-50'
              }`}
            >
              <div className="font-mono text-[10px] text-text-tertiary">{seq.sequenceRef}</div>
              <div className="text-xs font-bold text-text-primary truncate mt-0.5">
                {seq.title.split(':')[0]}
              </div>
              <div className="flex items-center justify-between text-[11px] text-text-secondary mt-2">
                <span>{seq.activeLeadsCount} leads</span>
                <span className="font-semibold text-emerald-700">{seq.conversionRatePct}%</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* 3. VUE ACTIVE (WATERFALL CASCADE VS TABLEAU LEADS) */}
      {viewStyle === 'WATERFALL' ? (
        <div className="bg-white border border-border-subtle rounded-xl p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-border-subtle pb-4">
            <div>
              <h2 className="text-sm font-bold text-text-primary">
                Cascade d&apos;Exécution & Taux de Rétention par Étape
              </h2>
              <p className="text-xs text-text-secondary">
                Visualisation des déperditions d&apos;attention de l&apos;onboarding patient
              </p>
            </div>
            <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              Taux de Clôture Global : {activeSeq.conversionRatePct}%
            </span>
          </div>

          <div className="space-y-4">
            {activeSeq.stages.map((st) => (
              <div key={st.stageId} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-primary text-white font-bold text-[10px] flex items-center justify-center">
                      {st.orderIndex}
                    </span>
                    <strong className="text-text-primary">{st.title}</strong>
                    <span className="text-text-tertiary font-mono">
                      ({st.channel} · {st.delayLabel})
                    </span>
                  </div>

                  <div className="flex items-center gap-3 font-mono">
                    <span className="text-text-secondary">
                      {st.enteredCount} entrés (-{st.dropCount} déperditions)
                    </span>
                    <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      {st.retentionPct}% rétention
                    </span>
                  </div>
                </div>

                {/* Barre Waterfall */}
                <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden flex">
                  <div
                    className="bg-primary h-3 rounded-full transition-all duration-500"
                    style={{ width: `${st.retentionPct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white border border-border-subtle rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-border-subtle flex items-center justify-between">
            <h3 className="text-sm font-bold text-text-primary">
              Étapes détaillées de la séquence ({activeSeq.stages.length} étapes configurées)
            </h3>
          </div>

          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-border-subtle text-text-secondary font-semibold">
                <th className="py-2.5 px-4">Étape / Titre</th>
                <th className="py-2.5 px-4">Canal</th>
                <th className="py-2.5 px-4">Délai</th>
                <th className="py-2.5 px-4">Contacts Entrés</th>
                <th className="py-2.5 px-4 text-right">Taux de Rétention</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle text-text-primary">
              {activeSeq.stages.map((st) => (
                <tr key={st.stageId} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-semibold text-text-primary">
                    {st.orderIndex}. {st.title}
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-text-secondary font-mono">
                      {st.channel}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-text-secondary">{st.delayLabel}</td>
                  <td className="py-3 px-4 font-mono">{st.enteredCount} contacts</td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">
                    {st.retentionPct}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
