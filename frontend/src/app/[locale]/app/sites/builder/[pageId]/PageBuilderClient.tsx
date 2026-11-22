'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Monitor,
  Tablet,
  Smartphone,
  Save,
  Eye,
  Globe,
  Plus,
  Trash2,
  Copy,
  Layers,
  Settings,
  Sparkles,
  Search,
  Type,
  FileText,
  MousePointer,
  FileSpreadsheet,
  Image as ImageIcon,
  Video,
  Clock,
  ShoppingBag,
  HelpCircle,
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { api } from '@/lib/api';
import type { PageSection, PageRow, PageColumn, PageElement, DeviceMode } from '@/lib/syncrolum/sites/types';
import {
  createDefaultHeroSection,
  createDefaultBenefitsSection,
  createDefaultProductsSection,
  createDefaultThankYouSection,
  resolveCustomValues,
} from '@/lib/syncrolum/sites/templates';

export function PageBuilderClient({
  initialPage,
  locale,
}: {
  initialPage: any;
  locale: string;
}) {
  const router = useRouter();

  // Content tree
  const [sections, setSections] = useState<PageSection[]>(() => {
    if (initialPage?.contentJson && Array.isArray(initialPage.contentJson) && initialPage.contentJson.length > 0) {
      return initialPage.contentJson;
    }
    return [createDefaultHeroSection(), createDefaultBenefitsSection()];
  });

  // Editor states
  const [deviceMode, setDeviceMode] = useState<DeviceMode>('desktop');
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [leftTab, setLeftTab] = useState<'ADD' | 'PRESETS' | 'LAYERS' | 'SEO'>('ADD');
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);

  // SEO
  const [seoTitle, setSeoTitle] = useState(initialPage?.seoMetaJson?.title || initialPage?.name || '');
  const [seoDesc, setSeoDesc] = useState(initialPage?.seoMetaJson?.description || '');

  // Saving & Publishing
  const [saving, setSaving] = useState(false);
  const [lastSavedTime, setLastSavedTime] = useState<string>('À l’instant');
  const [isPublished, setIsPublished] = useState<boolean>(initialPage?.isPublished ?? false);
  const [previewMode, setPreviewMode] = useState(false);

  // Auto-save debounce
  const isFirstMount = useRef(true);
  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    const timer = setTimeout(() => {
      void handleSave(false);
    }, 2500);
    return () => clearTimeout(timer);
  }, [sections, seoTitle, seoDesc]);

  async function handleSave(manual = false) {
    setSaving(true);
    try {
      await api(`/api/syncrolum/sites/pages/${initialPage.id}`, {
        method: 'PATCH',
        body: {
          contentJson: sections,
          seoMetaJson: { title: seoTitle, description: seoDesc },
          isPublished,
        },
      });
      const now = new Date();
      setLastSavedTime(
        `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`,
      );
    } catch {
      /* silent */
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish() {
    const nextStatus = !isPublished;
    setIsPublished(nextStatus);
    try {
      await api(`/api/syncrolum/sites/pages/${initialPage.id}`, {
        method: 'PATCH',
        body: { isPublished: nextStatus },
      });
    } catch {
      setIsPublished(!nextStatus);
    }
  }

  // Selected element lookup
  let activeElement: PageElement | null = null;
  for (const sec of sections) {
    for (const row of sec.rows) {
      for (const col of row.columns) {
        const found = col.elements.find((el: any) => el.id === selectedElementId);
        if (found) {
          activeElement = found;
          break;
        }
      }
    }
  }

  // Add Element helper
  function addElementToFirstColumn(type: PageElement['type']) {
    if (sections.length === 0) {
      setSections([createDefaultHeroSection()]);
      return;
    }

    const newEl: PageElement = {
      id: `el_${Date.now().toString(36)}`,
      type,
      props: {
        text: type === 'HEADING' ? 'Nouveau Titre Accrocheur' : type === 'BUTTON' ? 'Cliquez ici pour commander' : 'Nouveau paragraphe de contenu explicatif.',
        buttonUrl: '#',
        textAlign: 'center',
      },
    };

    setSections((prev) => {
      const copy = [...prev];
      const targetSec = copy[0];
      if (targetSec && targetSec.rows[0] && targetSec.rows[0].columns[0]) {
        targetSec.rows[0].columns[0].elements.push(newEl);
      }
      return copy;
    });

    setSelectedElementId(newEl.id);
  }

  // Add Section Preset
  function addPreset(presetType: 'HERO' | 'BENEFITS' | 'PRODUCTS' | 'THANK_YOU') {
    let newSec: PageSection;
    if (presetType === 'HERO') newSec = createDefaultHeroSection();
    else if (presetType === 'BENEFITS') newSec = createDefaultBenefitsSection();
    else if (presetType === 'PRODUCTS') newSec = createDefaultProductsSection();
    else newSec = createDefaultThankYouSection();

    setSections((prev) => [...prev, newSec]);
    setSelectedSectionId(newSec.id);
  }

  // Remove section
  function removeSection(id: string) {
    setSections((prev) => prev.filter((s) => s.id !== id));
    if (selectedSectionId === id) setSelectedSectionId(null);
  }

  // Remove element
  function removeElement(id: string) {
    setSections((prev) =>
      prev.map((s: any) => ({
        ...s,
        rows: s.rows.map((r: any) => ({
          ...r,
          columns: r.columns.map((c: any) => ({
            ...c,
            elements: c.elements.filter((el: any) => el.id !== id),
          })),
        })),
      })),
    );
    if (selectedElementId === id) setSelectedElementId(null);
  }

  // Update active element prop
  function updateActiveElementProp(key: string, value: unknown) {
    if (!selectedElementId) return;
    setSections((prev) =>
      prev.map((s: any) => ({
        ...s,
        rows: s.rows.map((r: any) => ({
          ...r,
          columns: r.columns.map((c: any) => ({
            ...c,
            elements: c.elements.map((el: any) => {
              if (el.id === selectedElementId) {
                return { ...el, props: { ...el.props, [key]: value } };
              }
              return el;
            }),
          })),
        })),
      })),
    );
  }

  const canvasWidth =
    deviceMode === 'mobile'
      ? 'w-[375px]'
      : deviceMode === 'tablet'
      ? 'w-[768px]'
      : 'w-full max-w-5xl';

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-100 text-slate-800 font-sans select-none overflow-hidden">
      {/* ───────── Top Bar ───────── */}
      <header className="h-14 border-b border-slate-200 bg-white px-4 flex items-center justify-between shrink-0 shadow-2xs z-30">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push(`/${locale}/app/sites`)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-50 transition"
            title="Quitter le constructeur"
          >
            <ArrowLeft className="h-4 w-4 text-slate-600" />
          </button>

          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-xs text-slate-900 truncate max-w-[200px]">
                {initialPage.project?.name} / {initialPage.name}
              </span>
              <span className="text-[10px] text-slate-400 font-mono">({initialPage.path})</span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
              <span className={`h-1.5 w-1.5 rounded-full ${saving ? 'bg-amber-500 animate-ping' : 'bg-emerald-500'}`} />
              <span>{saving ? 'Sauvegarde en cours…' : `Sauvegardé auto à ${lastSavedTime}`}</span>
            </div>
          </div>
        </div>

        {/* Center: Device Viewport Switcher */}
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
          <button
            type="button"
            onClick={() => setDeviceMode('desktop')}
            className={`p-1.5 rounded-lg transition ${
              deviceMode === 'desktop' ? 'bg-white text-teal-700 shadow-2xs font-bold' : 'text-slate-400 hover:text-slate-700'
            }`}
            title="Bureau (100%)"
          >
            <Monitor className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeviceMode('tablet')}
            className={`p-1.5 rounded-lg transition ${
              deviceMode === 'tablet' ? 'bg-white text-teal-700 shadow-2xs font-bold' : 'text-slate-400 hover:text-slate-700'
            }`}
            title="Tablette (768px)"
          >
            <Tablet className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeviceMode('mobile')}
            className={`p-1.5 rounded-lg transition ${
              deviceMode === 'mobile' ? 'bg-white text-teal-700 shadow-2xs font-bold' : 'text-slate-400 hover:text-slate-700'
            }`}
            title="Mobile (375px)"
          >
            <Smartphone className="h-4 w-4" />
          </button>
        </div>

        {/* Right Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewMode(!previewMode)}
            className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold transition ${
              previewMode ? 'bg-teal-50 text-teal-700 border-teal-300' : 'bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Eye className="h-4 w-4" />
            <span>{previewMode ? 'Éditer' : 'Aperçu'}</span>
          </button>

          <button
            type="button"
            onClick={handleTogglePublish}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold text-white transition shadow-2xs ${
              isPublished
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-teal-600 hover:bg-teal-700'
            }`}
          >
            <Check className="h-4 w-4" />
            <span>{isPublished ? 'En ligne (Publié)' : 'Publier la page'}</span>
          </button>
        </div>
      </header>

      {/* ───────── Workspace Area (Left Drawer + Central Canvas + Right Inspector) ───────── */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* LEFT FLYOUT (col-span-3) */}
        {!previewMode && (
          <aside
            className={`w-72 border-r border-slate-200 bg-white flex flex-col shrink-0 z-20 transition-all duration-200 ${
              leftOpen ? 'translate-x-0' : '-translate-x-full absolute h-full'
            }`}
          >
            {/* Flyout Tabs */}
            <div className="flex border-b border-slate-200 bg-slate-50/70 p-1 gap-1 text-[11px] font-bold">
              {[
                { id: 'ADD', label: 'Ajout' },
                { id: 'PRESETS', label: 'Sections' },
                { id: 'LAYERS', label: 'Calques' },
                { id: 'SEO', label: 'SEO' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setLeftTab(t.id as 'ADD' | 'PRESETS' | 'LAYERS' | 'SEO')}
                  className={`flex-1 py-1.5 rounded-md transition ${
                    leftTab === t.id ? 'bg-white text-teal-800 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Content of Left Tab */}
            <div className="p-4 overflow-y-auto flex-1 space-y-4 text-xs">
              {leftTab === 'ADD' && (
                <div className="space-y-4">
                  <div>
                    <span className="font-bold text-[10px] text-slate-400 uppercase tracking-wider block mb-2">
                      Éléments texte & médias
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { type: 'HEADING', label: 'Titre H1-H3', icon: Type },
                        { type: 'PARAGRAPH', label: 'Paragraphe', icon: FileText },
                        { type: 'BUTTON', label: 'Bouton CTA', icon: MousePointer },
                        { type: 'IMAGE', label: 'Image', icon: ImageIcon },
                        { type: 'VIDEO', label: 'Vidéo', icon: Video },
                        { type: 'COUNTDOWN', label: 'Compteur', icon: Clock },
                        { type: 'FORM', label: 'Formulaire', icon: FileSpreadsheet },
                        { type: 'PRODUCT_CARD', label: 'Produit', icon: ShoppingBag },
                      ].map((el) => {
                        const Icon = el.icon;
                        return (
                          <button
                            key={el.type}
                            type="button"
                            onClick={() => addElementToFirstColumn(el.type as PageElement['type'])}
                            className="p-3 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50/40 text-center transition flex flex-col items-center gap-1.5 shadow-2xs"
                          >
                            <Icon className="h-4 w-4 text-teal-600" />
                            <span className="font-bold text-slate-700 text-[11px]">{el.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {leftTab === 'PRESETS' && (
                <div className="space-y-2">
                  <span className="font-bold text-[10px] text-slate-400 uppercase tracking-wider block mb-2">
                    Sections pré-construites
                  </span>
                  {[
                    { type: 'HERO', label: 'Section Héros & Accroche', desc: 'Titre, sous-titre et bouton CTA' },
                    { type: 'BENEFITS', label: 'Grille de Bénéfices (3 col)', desc: 'Piliers de votre opportunité' },
                    { type: 'PRODUCTS', label: 'Catalogue & Bon de commande', desc: 'Produits avec prix XOF' },
                    { type: 'THANK_YOU', label: 'Page de Remerciement', desc: 'Validation et instructions' },
                  ].map((p) => (
                    <button
                      key={p.type}
                      type="button"
                      onClick={() => addPreset(p.type as any)}
                      className="w-full p-3 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50/40 text-left transition space-y-0.5"
                    >
                      <p className="font-bold text-slate-900">{p.label}</p>
                      <p className="text-[10px] text-slate-500">{p.desc}</p>
                    </button>
                  ))}
                </div>
              )}

              {leftTab === 'LAYERS' && (
                <div className="space-y-2">
                  <span className="font-bold text-[10px] text-slate-400 uppercase tracking-wider block mb-2">
                    Arborescence des calques
                  </span>
                  {sections.map((sec, idx) => (
                    <div
                      key={sec.id}
                      onClick={() => setSelectedSectionId(sec.id)}
                      className={`p-2.5 rounded-lg border text-xs cursor-pointer flex items-center justify-between ${
                        selectedSectionId === sec.id
                          ? 'border-teal-600 bg-teal-50 text-teal-900 font-bold'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span className="truncate">Section {idx + 1} ({sec.rows.length} lignes)</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeSection(sec.id);
                        }}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {leftTab === 'SEO' && (
                <div className="space-y-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Titre SEO (Balise Title)</label>
                    <input
                      type="text"
                      value={seoTitle}
                      onChange={(e) => setSeoTitle(e.target.value)}
                      placeholder="Titre accrocheur Google"
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Méta-description</label>
                    <textarea
                      rows={3}
                      value={seoDesc}
                      onChange={(e) => setSeoDesc(e.target.value)}
                      placeholder="Description affichée dans les moteurs de recherche..."
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-teal-500"
                    />
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}

        {/* CENTRAL CANVAS */}
        <main className="flex-1 bg-slate-200/70 overflow-y-auto p-4 md:p-8 flex justify-center items-start">
          <div
            className={`min-h-[700px] bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden transition-all duration-300 ${canvasWidth}`}
          >
            {sections.map((sec) => (
              <section
                key={sec.id}
                onClick={() => {
                  setSelectedSectionId(sec.id);
                  setSelectedElementId(null);
                }}
                style={{
                  backgroundColor: sec.styles?.backgroundColor || '#ffffff',
                  paddingTop: sec.styles?.paddingTop || '48px',
                  paddingBottom: sec.styles?.paddingBottom || '48px',
                }}
                className={`relative transition ${
                  selectedSectionId === sec.id && !previewMode
                    ? 'ring-2 ring-teal-500 ring-inset'
                    : 'hover:ring-1 hover:ring-teal-200 hover:ring-inset'
                }`}
              >
                {/* Section Controls Toolbar */}
                {!previewMode && selectedSectionId === sec.id && (
                  <div className="absolute top-2 right-2 bg-slate-900 text-white rounded-lg px-2 py-1 flex items-center gap-1.5 text-[11px] shadow-lg z-10">
                    <span className="font-bold text-teal-300">Section</span>
                    <button
                      type="button"
                      onClick={() => removeSection(sec.id)}
                      className="hover:text-rose-400 p-0.5"
                      title="Supprimer la section"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                )}

                <div className="max-w-4xl mx-auto px-6 space-y-6">
                  {sec.rows.map((row: any) => (
                    <div
                      key={row.id}
                      className={`grid gap-6 ${
                        row.columns.length === 1
                          ? 'grid-cols-1'
                          : row.columns.length === 2
                          ? 'grid-cols-1 md:grid-cols-2'
                          : row.columns.length === 3
                          ? 'grid-cols-1 md:grid-cols-3'
                          : 'grid-cols-1 md:grid-cols-4'
                      }`}
                    >
                      {row.columns.map((col: any) => (
                        <div key={col.id} className="space-y-4">
                          {col.elements.map((el: any) => {
                            const isSelected = selectedElementId === el.id;
                            const textResolved = resolveCustomValues(
                              el.props.text || '',
                              {
                                'contact.name': 'Amadou Koné',
                                'contact.email': 'amadou@example.com',
                                'custom_values.company_name': 'Syncrolum Pro',
                                'custom_values.phone': '+225 07 00 00 00',
                              },
                            );

                            return (
                              <div
                                key={el.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedElementId(el.id);
                                  setSelectedSectionId(sec.id);
                                }}
                                className={`relative cursor-pointer transition rounded-lg ${
                                  isSelected && !previewMode
                                    ? 'ring-2 ring-teal-600 ring-offset-2'
                                    : 'hover:ring-1 hover:ring-teal-400 hover:ring-offset-1'
                                }`}
                              >
                                {el.type === 'HEADING' && (
                                  <h2
                                    style={{
                                      textAlign: (el.props.textAlign as any) || 'center',
                                      color: el.props.color || '#0f172a',
                                    }}
                                    className="text-2xl md:text-3xl font-extrabold tracking-tight"
                                  >
                                    {textResolved}
                                  </h2>
                                )}

                                {el.type === 'PARAGRAPH' && (
                                  <p
                                    style={{
                                      textAlign: (el.props.textAlign as any) || 'center',
                                      color: el.props.color || '#475569',
                                    }}
                                    className="text-sm md:text-base leading-relaxed"
                                  >
                                    {textResolved}
                                  </p>
                                )}

                                {el.type === 'BUTTON' && (
                                  <div
                                    style={{ textAlign: (el.props.textAlign as any) || 'center' }}
                                  >
                                    <button
                                      type="button"
                                      style={{
                                        backgroundColor: el.props.backgroundColor || '#0d9488',
                                        color: '#ffffff',
                                      }}
                                      className="rounded-xl px-6 py-3 font-bold text-sm shadow-md hover:opacity-95 transition"
                                    >
                                      {textResolved}
                                    </button>
                                  </div>
                                )}

                                {el.type === 'COUNTDOWN' && (
                                  <div className="p-4 bg-teal-50 rounded-2xl border border-teal-200 text-center">
                                    <span className="text-[10px] font-bold text-teal-800 uppercase tracking-widest">
                                      Offre à durée limitée
                                    </span>
                                    <div className="flex justify-center gap-4 text-xl font-mono font-bold text-teal-950 mt-1">
                                      <span>02j</span>:<span>14h</span>:<span>45m</span>:<span>20s</span>
                                    </div>
                                  </div>
                                )}

                                {el.type === 'PRODUCT_CARD' && (
                                  <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-3">
                                    <span className="rounded bg-teal-50 text-teal-700 text-[10px] font-bold px-2 py-0.5 border border-teal-200">
                                      Produit Rattaché
                                    </span>
                                    <h4 className="font-bold text-slate-900 text-sm">{textResolved}</h4>
                                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                                      <span className="text-base font-extrabold text-teal-700">25 000 XOF</span>
                                      <button
                                        type="button"
                                        className="rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-bold text-white"
                                      >
                                        Commander
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </main>

        {/* RIGHT INSPECTOR (col-span-3) */}
        {!previewMode && (
          <aside
            className={`w-72 border-l border-slate-200 bg-white flex flex-col shrink-0 z-20 transition-all duration-200 ${
              rightOpen ? 'translate-x-0' : 'translate-x-full absolute right-0 h-full'
            }`}
          >
            <div className="p-3 border-b border-slate-200 bg-slate-50 font-bold text-xs text-slate-800 flex items-center justify-between">
              <span>Inspecteur & Styles</span>
              <Settings className="h-4 w-4 text-slate-500" />
            </div>

            <div className="p-4 overflow-y-auto flex-1 space-y-5 text-xs">
              {activeElement ? (
                <div className="space-y-4">
                  <span className="font-bold text-[10px] text-teal-700 uppercase tracking-wider block bg-teal-50 px-2 py-1 rounded">
                    Élément : {activeElement.type}
                  </span>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Contenu texte</label>
                    <textarea
                      rows={3}
                      value={activeElement.props.text || ''}
                      onChange={(e) => updateActiveElementProp('text', e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-teal-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Alignement</label>
                    <div className="grid grid-cols-3 gap-1">
                      {['left', 'center', 'right'].map((align) => (
                        <button
                          key={align}
                          type="button"
                          onClick={() => updateActiveElementProp('textAlign', align)}
                          className={`py-1 rounded border capitalize ${
                            activeElement?.props.textAlign === align
                              ? 'bg-teal-50 border-teal-600 text-teal-800 font-bold'
                              : 'border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {align}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Couleur du texte</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={activeElement.props.color || '#0f172a'}
                        onChange={(e) => updateActiveElementProp('color', e.target.value)}
                        className="h-8 w-10 rounded border border-slate-200 cursor-pointer"
                      />
                      <span className="font-mono text-slate-600">{activeElement.props.color || '#0f172a'}</span>
                    </div>
                  </div>

                  {/* Variables dynamiques */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                    <p className="font-bold text-slate-800 text-[11px]">Variables personnalisées</p>
                    <div className="flex flex-wrap gap-1 text-[10px]">
                      {[
                        '{{ contact.name }}',
                        '{{ contact.email }}',
                        '{{ custom_values.company_name }}',
                        '{{ custom_values.phone }}',
                      ].map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() =>
                            updateActiveElementProp(
                              'text',
                              `${activeElement?.props.text || ''} ${tag}`,
                            )
                          }
                          className="bg-white border border-slate-200 rounded px-1.5 py-0.5 hover:border-teal-400 font-mono"
                        >
                          + {tag}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeElement(activeElement!.id)}
                    className="w-full py-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 font-bold text-xs"
                  >
                    Supprimer cet élément
                  </button>
                </div>
              ) : selectedSectionId ? (
                <div className="space-y-4">
                  <span className="font-bold text-[10px] text-teal-700 uppercase tracking-wider block bg-teal-50 px-2 py-1 rounded">
                    Section sélectionnée
                  </span>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Couleur de fond</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        defaultValue="#ffffff"
                        onChange={(e) => {
                          setSections((prev) =>
                            prev.map((s) => {
                              if (s.id === selectedSectionId) {
                                return {
                                  ...s,
                                  styles: { ...s.styles, backgroundColor: e.target.value },
                                };
                              }
                              return s;
                            }),
                          );
                        }}
                        className="h-8 w-10 rounded border border-slate-200 cursor-pointer"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Espacement vertical (Padding)</label>
                    <select
                      defaultValue="48px"
                      onChange={(e) => {
                        setSections((prev) =>
                          prev.map((s) => {
                            if (s.id === selectedSectionId) {
                              return {
                                ...s,
                                styles: {
                                  ...s.styles,
                                  paddingTop: e.target.value,
                                  paddingBottom: e.target.value,
                                },
                              };
                            }
                            return s;
                          }),
                        );
                      }}
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none"
                    >
                      <option value="24px">Compact (24px)</option>
                      <option value="48px">Normal (48px)</option>
                      <option value="80px">Spacieux (80px)</option>
                    </select>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center text-slate-400 text-xs">
                  Sélectionnez un élément ou une section sur la page pour ajuster ses propriétés.
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
