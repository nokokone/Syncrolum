'use client';

import React, { useState } from 'react';
import {
  AUTOMATED_SEQUENCES_DATA,
  EXECUTION_TRACES_DATA,
  WATERFALL_STEPS_DATA,
} from '@/data/socialAndSequencesMockData';
import { SequenceExecutionTrace, TelemetryViewMode } from '@/types/socialAndSequences';

export interface SequenceTelemetryHubProps {
  onToast?: (message: string) => void;
}

const DEFAULT_TRACE: SequenceExecutionTrace = EXECUTION_TRACES_DATA[0] ?? {
  traceId: 'TRC-910482',
  contactId: 'cnt_abj_40912',
  dossierCode: '#ADM-2024-8841',
  patientName: 'M. Kouassi Marc',
  contactHandle: '+225 07 48 92 11',
  timestampGmt: '18 Nov. 14:22:10 GMT',
  currentStep: 'Étape 04 (SMS/WA)',
  actionNode: 'WA Cloud API #ACC-8821',
  statusLabel: 'Délivré & Lu',
  statusTone: 'success',
  latencyMs: 312,
  nextAction: 'RDV Box 02 à 16:30',
  rawPayload: {},
};

export function SequenceTelemetryHub({ onToast = () => {} }: SequenceTelemetryHubProps) {
  const [telemetryView, setTelemetryView] = useState<TelemetryViewMode>('waterfall');
  const [selectedSequenceId, setSelectedSequenceId] = useState<string>(
    AUTOMATED_SEQUENCES_DATA[0]?.id ?? 'SEQ-CARDIO-2024-07',
  );
  const [selectedTrace, setSelectedTrace] = useState<SequenceExecutionTrace>(
    EXECUTION_TRACES_DATA[0] ?? DEFAULT_TRACE,
  );
  const [h24RuleApplied, setH24RuleApplied] = useState<boolean>(true);
  const [searchTrace, setSearchTrace] = useState<string>('');

  const filteredTraces = EXECUTION_TRACES_DATA.filter(
    (tr) =>
      tr.patientName.toLowerCase().includes(searchTrace.toLowerCase()) ||
      tr.traceId.toLowerCase().includes(searchTrace.toLowerCase()) ||
      tr.contactHandle.toLowerCase().includes(searchTrace.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      {/* Bannière Recommandation IA H+24 */}
      {h24RuleApplied && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex items-center justify-between gap-3">
          <div>
            <strong className="text-emerald-800">Recommandation IA appliquée :</strong> La bascule
            de secours WhatsApp de la Branche NON est cadencée à{' '}
            <code className="font-mono font-bold">H+24</code> (gain projeté :{' '}
            <strong className="text-emerald-700">+4,2 % / +59 patients sécurisés</strong>) sur{' '}
            <code className="font-mono text-[#00685f]">{selectedSequenceId}</code>.
          </div>
          <button
            type="button"
            onClick={() => setH24RuleApplied(false)}
            className="text-emerald-800 font-semibold text-xs"
          >
            ✕
          </button>
        </div>
      )}

      {/* En-tête & Sélecteur de séquence */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-lg font-bold text-slate-900">
              Journal d&apos;Exécution & Télémétrie de la Séquence
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              ● En écoute continue (Temps réel)
            </span>
            <span className="px-2 py-0.5 rounded font-mono text-xs bg-slate-100 text-slate-700">
              {selectedSequenceId}
            </span>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Sous-compte : Clinique Médicale Abidjan Nord (SUB-8821) • Latence télémétrique :{' '}
            <strong className="font-mono">42ms</strong>
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <select
            value={selectedSequenceId}
            onChange={(e) => setSelectedSequenceId(e.target.value)}
            aria-label="Sélectionner une séquence automatisée"
            className="h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-900"
          >
            {AUTOMATED_SEQUENCES_DATA.map((seq) => (
              <option key={seq.id} value={seq.id}>
                {seq.id} — {seq.name}
              </option>
            ))}
          </select>

          <div className="inline-flex bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs">
            <button
              type="button"
              onClick={() => setTelemetryView('waterfall')}
              className={`px-3 py-1 rounded-md font-medium ${
                telemetryView === 'waterfall'
                  ? 'bg-[#00685f] text-white font-semibold'
                  : 'text-slate-600'
              }`}
            >
              Flux Waterfall
            </button>
            <button
              type="button"
              onClick={() => setTelemetryView('table')}
              className={`px-3 py-1 rounded-md font-medium ${
                telemetryView === 'table'
                  ? 'bg-[#00685f] text-white font-semibold'
                  : 'text-slate-600'
              }`}
            >
              Vue Tableau Détaillé
            </button>
          </div>
        </div>
      </div>

      {/* KPIs de Performance Globale */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Volume Entrant
          </span>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            1 420 <span className="text-xs font-normal text-slate-500">100 %</span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Complétion Finale
          </span>
          <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
            83.4 % <span className="text-xs font-normal text-slate-500">(1 184)</span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Sorties Utiles Hâtives
          </span>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            15.4 % <span className="text-xs font-normal text-slate-500">(218)</span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Pertes / Friction Totale
          </span>
          <div className="text-2xl font-bold text-red-600 mt-1 tabular-nums">
            1.2 % <span className="text-xs font-normal text-slate-500">(18 leads)</span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Durée Médiane Cycle
          </span>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            4.2 <span className="text-xs font-normal text-slate-500">jours</span>
          </div>
        </div>
      </div>

      {/* Vue Flux Waterfall */}
      {telemetryView === 'waterfall' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 space-y-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
              Cascade Séquentielle des Rétentions & Déperditions
            </h3>

            <div className="space-y-4">
              {WATERFALL_STEPS_DATA.map((node) => (
                <div
                  key={node.code}
                  className="p-4 rounded-xl bg-slate-50/70 border border-slate-200 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <span className="text-xs font-bold text-slate-900">
                        Étape {node.stepOrder} — {node.title}
                      </span>
                      <span className="ml-2 font-mono text-[11px] text-slate-500">
                        ({node.code})
                      </span>
                    </div>
                    <span className="text-xs font-mono font-semibold text-emerald-700 tabular-nums">
                      {node.inputCount.toLocaleString('fr-FR')} • {node.metricBadge}
                    </span>
                  </div>

                  <div className="w-full h-6 bg-slate-200/80 rounded-md overflow-hidden flex text-[11px] font-semibold text-white">
                    <div
                      style={{ width: `${Math.min(node.primaryBarPercent, 100)}%` }}
                      className="bg-[#00685f] h-full flex items-center px-2.5 truncate tabular-nums"
                    >
                      {node.primaryBarLabel}
                    </div>
                    {node.secondaryBarPercent && node.secondaryBarLabel && (
                      <div
                        style={{ width: `${Math.min(node.secondaryBarPercent, 35)}%` }}
                        className="bg-emerald-600 h-full flex items-center px-2 truncate tabular-nums"
                      >
                        {node.secondaryBarLabel}
                      </div>
                    )}
                  </div>

                  <p className="text-[11px] text-slate-600">{node.footerNote}</p>
                </div>
              ))}
            </div>
          </div>

          <aside className="lg:col-span-4 space-y-4">
            <div className="bg-white border-2 border-teal-600/30 rounded-xl p-5 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">
                  Recommandation IA Syncrolum
                </span>
                <span className="px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  ACTIF H+24
                </span>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                Bascule SMS/WhatsApp avancée à <strong>H+24</strong> (au lieu de H+36) sur la
                branche Email 02 : <strong>+59 patients sécurisés (+4.2 %)</strong>.
              </p>
              <button
                type="button"
                onClick={() =>
                  onToast('Rapport d’entonnoir PDF exporté pour la séquence SEQ-CARDIO-2024-07.')
                }
                className="w-full h-8 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-800"
              >
                Exporter le rapport d&apos;entonnoir PDF
              </button>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5 text-xs">
              <h4 className="font-bold text-slate-900">Délivrabilité Opérateurs & FAI</h4>
              {[
                { name: 'Orange Côte d’Ivoire', rate: '99.8 %' },
                { name: 'MTN Côte d’Ivoire', rate: '99.5 %' },
                { name: 'Google Workspace (Gmail)', rate: '100 %' },
                { name: 'Yahoo Mail', rate: '100 %' },
              ].map((op) => (
                <div
                  key={op.name}
                  className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100"
                >
                  <span className="font-medium text-slate-800">{op.name}</span>
                  <span className="font-mono font-bold text-emerald-700 tabular-nums">
                    {op.rate}
                  </span>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}

      {/* Vue Tableau Détaillé + Inspecteur de Trace JSON */}
      {telemetryView === 'table' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <span className="text-sm font-bold text-slate-900">
                Traces d&apos;Exécution en Direct ({filteredTraces.length})
              </span>
              <input
                type="text"
                value={searchTrace}
                onChange={(e) => setSearchTrace(e.target.value)}
                placeholder="Rechercher patient, trace ID, tél..."
                className="h-8 w-64 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 uppercase text-[10px] border-b border-slate-200">
                    <th className="py-2.5 px-3">Horodatage</th>
                    <th className="py-2.5 px-3">Patient</th>
                    <th className="py-2.5 px-3">Étape</th>
                    <th className="py-2.5 px-3">Statut</th>
                    <th className="py-2.5 px-3 text-right">Latence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTraces.map((tr) => {
                    const active = selectedTrace.traceId === tr.traceId;
                    return (
                      <tr
                        key={tr.traceId}
                        onClick={() => setSelectedTrace(tr)}
                        className={`cursor-pointer transition-colors ${
                          active ? 'bg-[#F0FDFA]' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-3 px-3 font-mono text-[11px] text-slate-600 tabular-nums">
                          {tr.timestampGmt}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900">{tr.patientName}</div>
                          <div className="font-mono text-[11px] text-slate-500">
                            {tr.contactHandle}
                          </div>
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-800">{tr.currentStep}</td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            {tr.statusLabel}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                          {tr.latencyMs} ms
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <aside className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-xs font-bold text-slate-900">
                  Trace : #{selectedTrace.traceId}
                </span>
                <p className="text-[11px] text-slate-500">
                  {selectedTrace.patientName} • Dossier {selectedTrace.dossierCode}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onToast(`Étape réinjectée en file d'attente pour ${selectedTrace.patientName}.`)
                }
                className="h-7 px-2.5 rounded border border-slate-200 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
              >
                Renvoyer l&apos;étape
              </button>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Contact CRM :</span>
                <span className="font-mono text-slate-900">{selectedTrace.contactId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Prochaine action :</span>
                <span className="font-semibold text-slate-900">{selectedTrace.nextAction}</span>
              </div>
            </div>

            <pre className="bg-slate-900 text-teal-200 rounded-xl p-3 font-mono text-[11px] overflow-x-auto leading-relaxed">
              <code>{JSON.stringify(selectedTrace.rawPayload, null, 2)}</code>
            </pre>
          </aside>
        </div>
      )}

      {/* Catalogue rapide des 6 séquences automatisées */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 shadow-xs">
        <h3 className="text-sm font-bold text-slate-900">
          Séquences Automatisées Configurées ({AUTOMATED_SEQUENCES_DATA.length})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {AUTOMATED_SEQUENCES_DATA.map((seq) => (
            <div
              key={seq.id}
              onClick={() => setSelectedSequenceId(seq.id)}
              className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                selectedSequenceId === seq.id
                  ? 'border-[#00685f] bg-[#F0FDFA]/60'
                  : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-900">{seq.name}</span>
                <span className="font-mono text-[11px] text-[#00685f] font-semibold">{seq.id}</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">Déclencheur : {seq.triggerLabel}</p>
              <div className="mt-2 pt-2 border-t border-slate-200/70 flex items-center justify-between text-[11px]">
                <span className="tabular-nums font-semibold text-slate-800">
                  {seq.enrolledCount} inscrits • Ouv. {seq.openRate}
                </span>
                <span className="text-emerald-700 font-medium">{seq.conversionMetric}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
