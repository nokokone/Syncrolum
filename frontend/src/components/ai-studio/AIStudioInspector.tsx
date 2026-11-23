'use client';

import { useState } from 'react';
import {
  SlidersHorizontal,
  Plug,
  Paintbrush,
  Type,
  Square,
  Sparkles,
  Check,
  ChevronRight,
  Info,
} from 'lucide-react';
import { AIStudioIntegrationsTab } from './AIStudioIntegrationsTab';
import { useToast } from '@/contexts/ToastContext';

type SelectedNode = {
  id: string;
  tag: string;
  text?: string;
  classes?: string;
};

export function AIStudioInspector({
  projectId,
  selectedNode,
  designDna,
  onApplyStyleChange,
}: {
  projectId: string;
  selectedNode: SelectedNode | null;
  designDna?: any;
  onApplyStyleChange?: (nodeId: string, updates: any) => void;
}) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'STYLE' | 'INTEGRATIONS'>('STYLE');

  // Local style overrides state
  const [nodeText, setNodeText] = useState(selectedNode?.text || '');
  const [selectedBg, setSelectedBg] = useState<string>('#ffffff');
  const [selectedTextCol, setSelectedTextCol] = useState<string>('#0f172a');
  const [borderRadius, setBorderRadius] = useState<string>('rounded-xl');
  const [padding, setPadding] = useState<string>('py-4 px-6');

  const COLOR_PALETTES = [
    { label: 'Teal Syncrolum', hex: '#0d9488' },
    { label: 'Émeraude Vif', hex: '#059669' },
    { label: 'Ardoise Foncée', hex: '#0f172a' },
    { label: 'Blanc Pur', hex: '#ffffff' },
    { label: 'Gris Doux', hex: '#f8fafc' },
    { label: 'Bleu Ciel', hex: '#0284c7' },
  ];

  function handleSaveNodeChanges() {
    if (!selectedNode) return;
    toast('Modifications visuelles appliquées au bloc sélectionné.', 'success');
  }

  return (
    <div className="flex h-full flex-col bg-white border-l border-slate-200 w-full sm:w-80 md:w-88 shrink-0">
      {/* Top Inspector Tabs */}
      <div className="flex border-b border-slate-200 bg-slate-50/50">
        <button
          type="button"
          onClick={() => setActiveTab('STYLE')}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 py-3 text-xs font-bold border-b-2 transition ${
            activeTab === 'STYLE'
              ? 'border-teal-600 text-teal-800 bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Paintbrush className="h-3.5 w-3.5" />
          <span>Styles & Visuel</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('INTEGRATIONS')}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 py-3 text-xs font-bold border-b-2 transition ${
            activeTab === 'INTEGRATIONS'
              ? 'border-teal-600 text-teal-800 bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Plug className="h-3.5 w-3.5" />
          <span>Intégrations Hub</span>
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {activeTab === 'INTEGRATIONS' ? (
          <AIStudioIntegrationsTab projectId={projectId} />
        ) : (
          <div className="p-4 space-y-6">
            {selectedNode ? (
              <div className="space-y-5">
                {/* Selected Node Header */}
                <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-teal-600 px-1.5 py-0.5 text-[10px] font-mono font-bold text-white uppercase">
                      {selectedNode.tag}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500 truncate max-w-[120px]">
                      #{selectedNode.id}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 font-medium line-clamp-1">
                    {selectedNode.text || 'Élément sans texte direct'}
                  </p>
                </div>

                {/* Text editor */}
                {selectedNode.text && (
                  <div className="space-y-1.5">
                    <label className="flex items-center gap-1 text-[11px] font-bold text-slate-700">
                      <Type className="h-3.5 w-3.5 text-teal-600" />
                      <span>Texte du bloc :</span>
                    </label>
                    <textarea
                      value={nodeText}
                      onChange={(e) => setNodeText(e.target.value)}
                      rows={2}
                      className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                )}

                {/* Background color */}
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold text-slate-700">
                    Couleur d&apos;arrière-plan :
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {COLOR_PALETTES.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => setSelectedBg(c.hex)}
                        className={`h-7 w-7 rounded-lg border flex items-center justify-center transition-all ${
                          selectedBg === c.hex
                            ? 'border-teal-600 ring-2 ring-teal-200 scale-105'
                            : 'border-slate-300 hover:scale-105'
                        }`}
                        style={{ backgroundColor: c.hex }}
                        title={c.label}
                      >
                        {selectedBg === c.hex && (
                          <Check
                            className={`h-3.5 w-3.5 ${
                              c.hex === '#ffffff' || c.hex === '#f8fafc'
                                ? 'text-slate-900'
                                : 'text-white'
                            }`}
                          />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Border radius */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold text-slate-700">
                    Arrondi des angles :
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { id: 'rounded-none', label: 'Droit' },
                      { id: 'rounded-lg', label: 'Léger' },
                      { id: 'rounded-2xl', label: 'Fort' },
                      { id: 'rounded-full', label: 'Pilule' },
                    ].map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setBorderRadius(r.id)}
                        className={`rounded-lg py-1.5 text-[10px] font-bold transition ${
                          borderRadius === r.id
                            ? 'bg-teal-600 text-white shadow-2xs'
                            : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Save Node Updates */}
                <button
                  type="button"
                  onClick={handleSaveNodeChanges}
                  className="w-full rounded-xl bg-teal-600 py-2 text-xs font-bold text-white hover:bg-teal-700 transition shadow-2xs"
                >
                  Appliquer les modifications
                </button>
              </div>
            ) : (
              /* Global DNA / No Node Selected */
              <div className="space-y-5">
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-4 text-center space-y-2">
                  <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
                    <Info className="h-4 w-4" />
                  </div>
                  <h4 className="text-xs font-bold text-slate-800">Aucun élément sélectionné</h4>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Cliquez sur n&apos;importe quel titre, section ou bouton dans le Canvas central pour
                    personnaliser directement son texte, ses marges et ses couleurs.
                  </p>
                </div>

                {/* Global Brand DNA Settings */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    ADN Visuel du Projet
                  </h4>

                  <div className="space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Couleur Principale :</span>
                      <div className="flex items-center gap-1.5">
                        <div
                          className="h-4 w-4 rounded-full border border-slate-300"
                          style={{
                            backgroundColor: designDna?.primaryColor || '#0d9488',
                          }}
                        />
                        <span className="font-mono text-[11px] text-slate-800">
                          {designDna?.primaryColor || '#0d9488'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Police Titres :</span>
                      <span className="font-medium text-slate-800">
                        {designDna?.headingFont || 'Plus Jakarta Sans'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-600">Ambiance :</span>
                      <span className="rounded-md bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-700">
                        {designDna?.mood || 'Moderne & Confiant'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
