'use client';

import { useState, useEffect } from 'react';
import {
  Paintbrush,
  Plug,
  Type,
  Sparkles,
  Check,
  Info,
  Link as LinkIcon,
  Image as ImageIcon,
  Eye,
  Sliders,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Maximize2,
} from 'lucide-react';
import { AIStudioIntegrationsTab } from './AIStudioIntegrationsTab';
import { useToast } from '@/contexts/ToastContext';

export type SelectedVisualNode = {
  id: string;
  tag: string;
  text?: string;
  classes?: string;
  href?: string;
  src?: string;
  alt?: string;
};

export function AIStudioInspector({
  projectId,
  selectedNode,
  designDna,
  onApplyStyleChange,
  onApplyContentChange,
  onAskAiAboutNode,
}: {
  projectId: string;
  selectedNode: SelectedVisualNode | null;
  designDna?: any;
  onApplyStyleChange?: (nodeId: string, styleUpdates: Record<string, string>) => void;
  onApplyContentChange?: (
    nodeId: string,
    contentUpdates: {
      text?: string | undefined;
      href?: string | undefined;
      src?: string | undefined;
      alt?: string | undefined;
    },
  ) => void;
  onAskAiAboutNode?: (prompt: string) => void;
}) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'STYLE' | 'INTEGRATIONS'>('STYLE');
  const [subTab, setSubTab] = useState<'CONTENT' | 'STYLE'>('CONTENT');

  // Form states for Content
  const [nodeText, setNodeText] = useState(selectedNode?.text || '');
  const [nodeHref, setNodeHref] = useState(selectedNode?.href || '');
  const [nodeSrc, setNodeSrc] = useState(selectedNode?.src || '');
  const [nodeAlt, setNodeAlt] = useState(selectedNode?.alt || '');

  // Form states for Style
  const [selectedBg, setSelectedBg] = useState<string>('');
  const [selectedTextCol, setSelectedTextCol] = useState<string>('');
  const [fontSize, setFontSize] = useState<string>('text-base');
  const [fontWeight, setFontWeight] = useState<string>('font-normal');
  const [textAlign, setTextAlign] = useState<'left' | 'center' | 'right'>('left');
  const [borderRadius, setBorderRadius] = useState<string>('rounded-xl');
  const [paddingSize, setPaddingSize] = useState<string>('p-4');

  // Sync form states when selectedNode changes
  useEffect(() => {
    if (selectedNode) {
      setNodeText(selectedNode.text || '');
      setNodeHref(selectedNode.href || '');
      setNodeSrc(selectedNode.src || '');
      setNodeAlt(selectedNode.alt || '');
    }
  }, [selectedNode]);

  const COLOR_PALETTES = [
    { label: 'Teal Syncrolum', hex: '#0d9488' },
    { label: 'Teal Foncé', hex: '#0f766e' },
    { label: 'Émeraude Vif', hex: '#059669' },
    { label: 'Ardoise Foncée', hex: '#0f172a' },
    { label: 'Gris Neutre', hex: '#64748b' },
    { label: 'Blanc Pur', hex: '#ffffff' },
    { label: 'Gris Doux', hex: '#f8fafc' },
    { label: 'Noir Profond', hex: '#020617' },
  ];

  function handleSaveContent() {
    if (!selectedNode) return;
    onApplyContentChange?.(selectedNode.id, {
      text: nodeText,
      href: nodeHref || undefined,
      src: nodeSrc || undefined,
      alt: nodeAlt || undefined,
    });
    toast('Contenu mis à jour avec succès.', 'success');
  }

  function handleSaveStyle(updates: Record<string, string>) {
    if (!selectedNode) return;
    onApplyStyleChange?.(selectedNode.id, updates);
  }

  function handleAskAi(actionType: string) {
    if (!selectedNode) return;
    let prompt = '';
    if (actionType === 'REWRITE') {
      prompt = `Améliore le copywriting du bloc ${selectedNode.tag} (ID: ${selectedNode.id}) avec un texte percutant, orienté conversion, en français. Texte actuel : "${nodeText}"`;
    } else if (actionType === 'REDESIGN') {
      prompt = `Propose un style visuel moderne et élégant pour le bloc ${selectedNode.tag} (ID: ${selectedNode.id}) respectant l'ADN Syncrolum Teal/Émeraude.`;
    } else {
      prompt = `Optimise le composant ${selectedNode.tag} (#${selectedNode.id}) pour maximiser l'engagement des visiteurs.`;
    }
    onAskAiAboutNode?.(prompt);
  }

  const isLinkOrButton =
    selectedNode?.tag === 'A' ||
    selectedNode?.tag === 'BUTTON' ||
    selectedNode?.classes?.includes('btn');
  const isImage = selectedNode?.tag === 'IMG';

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
          <span>Propriétés & Style</span>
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
          <div className="p-4 space-y-5">
            {selectedNode ? (
              <div className="space-y-4">
                {/* Selected Node Badge Header */}
                <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-teal-600 px-1.5 py-0.5 text-[10px] font-mono font-bold text-white uppercase tracking-wider">
                      {selectedNode.tag}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500 truncate max-w-[120px]">
                      #{selectedNode.id}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 font-medium line-clamp-1">
                    {selectedNode.text || 'Élément sélectionné sur le canvas'}
                  </p>

                  {/* Ask AI quick action */}
                  <button
                    type="button"
                    onClick={() => handleAskAi('REWRITE')}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-600/10 py-1.5 text-[11px] font-bold text-teal-800 hover:bg-teal-600 hover:text-white transition"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                    <span>Demander à l&apos;IA sur cet élément</span>
                  </button>
                </div>

                {/* Subtabs Contenu / Style */}
                <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                  <button
                    type="button"
                    onClick={() => setSubTab('CONTENT')}
                    className={`flex-1 py-1 text-xs font-bold rounded-md transition ${
                      subTab === 'CONTENT'
                        ? 'bg-white text-teal-800 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Contenu
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubTab('STYLE')}
                    className={`flex-1 py-1 text-xs font-bold rounded-md transition ${
                      subTab === 'STYLE'
                        ? 'bg-white text-teal-800 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Styles & Marges
                  </button>
                </div>

                {/* Subtab 1: Contenu */}
                {subTab === 'CONTENT' && (
                  <div className="space-y-4">
                    {/* Text field */}
                    <div className="space-y-1.5">
                      <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                        <Type className="h-3.5 w-3.5 text-teal-600" />
                        <span>Texte affiché :</span>
                      </label>
                      <textarea
                        value={nodeText}
                        onChange={(e) => setNodeText(e.target.value)}
                        rows={3}
                        className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                        placeholder="Saisissez le texte..."
                      />
                    </div>

                    {/* URL / Href si bouton ou lien */}
                    {isLinkOrButton && (
                      <div className="space-y-1.5">
                        <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                          <LinkIcon className="h-3.5 w-3.5 text-teal-600" />
                          <span>Lien de redirection (href) :</span>
                        </label>
                        <input
                          type="text"
                          value={nodeHref}
                          onChange={(e) => setNodeHref(e.target.value)}
                          placeholder="#/pricing ou https://..."
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                        />
                      </div>
                    )}

                    {/* Image src/alt si image */}
                    {isImage && (
                      <div className="space-y-3">
                        <div className="space-y-1.5">
                          <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                            <ImageIcon className="h-3.5 w-3.5 text-teal-600" />
                            <span>URL de l&apos;image :</span>
                          </label>
                          <input
                            type="text"
                            value={nodeSrc}
                            onChange={(e) => setNodeSrc(e.target.value)}
                            placeholder="https://images.unsplash.com/..."
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="block text-xs font-bold text-slate-700">
                            Texte alternatif (Alt SEO) :
                          </label>
                          <input
                            type="text"
                            value={nodeAlt}
                            onChange={(e) => setNodeAlt(e.target.value)}
                            placeholder="Description de l'image"
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                          />
                        </div>
                      </div>
                    )}

                    {/* Button apply content */}
                    <button
                      type="button"
                      onClick={handleSaveContent}
                      className="w-full rounded-xl bg-teal-600 py-2.5 text-xs font-bold text-white hover:bg-teal-700 transition shadow-2xs"
                    >
                      Appliquer le contenu
                    </button>
                  </div>
                )}

                {/* Subtab 2: Styles */}
                {subTab === 'STYLE' && (
                  <div className="space-y-4">
                    {/* Background Color */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">
                        Couleur d&apos;arrière-plan :
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {COLOR_PALETTES.map((c) => (
                          <button
                            key={c.hex}
                            type="button"
                            onClick={() => {
                              setSelectedBg(c.hex);
                              handleSaveStyle({ backgroundColor: c.hex });
                            }}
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

                    {/* Text Color */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">
                        Couleur du texte :
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {COLOR_PALETTES.map((c) => (
                          <button
                            key={c.hex}
                            type="button"
                            onClick={() => {
                              setSelectedTextCol(c.hex);
                              handleSaveStyle({ color: c.hex });
                            }}
                            className={`h-7 w-7 rounded-lg border flex items-center justify-center transition-all ${
                              selectedTextCol === c.hex
                                ? 'border-teal-600 ring-2 ring-teal-200 scale-105'
                                : 'border-slate-300 hover:scale-105'
                            }`}
                            style={{ backgroundColor: c.hex }}
                            title={c.label}
                          >
                            {selectedTextCol === c.hex && (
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

                    {/* Text Alignment */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">
                        Alignement du texte :
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setTextAlign('left');
                            handleSaveStyle({ textAlign: 'left' });
                          }}
                          className={`rounded-lg py-1.5 flex items-center justify-center text-xs font-bold transition ${
                            textAlign === 'left'
                              ? 'bg-teal-600 text-white'
                              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <AlignLeft className="h-3.5 w-3.5 mr-1" /> Gauche
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTextAlign('center');
                            handleSaveStyle({ textAlign: 'center' });
                          }}
                          className={`rounded-lg py-1.5 flex items-center justify-center text-xs font-bold transition ${
                            textAlign === 'center'
                              ? 'bg-teal-600 text-white'
                              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <AlignCenter className="h-3.5 w-3.5 mr-1" /> Centre
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTextAlign('right');
                            handleSaveStyle({ textAlign: 'right' });
                          }}
                          className={`rounded-lg py-1.5 flex items-center justify-center text-xs font-bold transition ${
                            textAlign === 'right'
                              ? 'bg-teal-600 text-white'
                              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <AlignRight className="h-3.5 w-3.5 mr-1" /> Droite
                        </button>
                      </div>
                    </div>

                    {/* Border radius */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">
                        Rayon de bordure (Arrondi) :
                      </label>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[
                          { id: '0px', label: 'Droit' },
                          { id: '8px', label: '8px' },
                          { id: '16px', label: '16px' },
                          { id: '9999px', label: 'Pilule' },
                        ].map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => {
                              setBorderRadius(r.id);
                              handleSaveStyle({ borderRadius: r.id });
                            }}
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
                  </div>
                )}
              </div>
            ) : (
              /* Global DNA / No Node Selected */
              <div className="space-y-5">
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-4 text-center space-y-2">
                  <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
                    <Info className="h-4 w-4" />
                  </div>
                  <h4 className="text-xs font-bold text-slate-800">
                    Mode Sélection Visuelle Actif
                  </h4>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Cliquez sur n&apos;importe quel élément, bouton ou section dans le Canvas
                    central pour personnaliser directement son texte, ses marges, ses liens et ses
                    couleurs.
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
