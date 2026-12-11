'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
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
  Undo2,
  Redo2,
  ArrowUp,
  ArrowDown,
  MessageSquare,
  Percent,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';
import type {
  PageSection,
  PageRow,
  PageColumn,
  PageElement,
  DeviceMode,
} from '@/lib/syncrolum/sites/types';
import {
  createDefaultHeroSection,
  createDefaultBenefitsSection,
  createDefaultProductsSection,
  createDefaultThankYouSection,
  resolveCustomValues,
} from '@/lib/syncrolum/sites/templates';

export function PageBuilderClient({ initialPage, locale }: { initialPage: any; locale: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const isVariantB = searchParams?.get('variant') === 'B';
  const [activeVariant, setActiveVariant] = useState<'A' | 'B'>(isVariantB ? 'B' : 'A');

  // Initialize sections from variant or main content
  const initialSections = (): PageSection[] => {
    if (activeVariant === 'B') {
      if (
        initialPage?.variationContentJson &&
        Array.isArray(initialPage.variationContentJson) &&
        initialPage.variationContentJson.length > 0
      ) {
        return initialPage.variationContentJson;
      }
      if (
        initialPage?.contentJson &&
        Array.isArray(initialPage.contentJson) &&
        initialPage.contentJson.length > 0
      ) {
        return initialPage.contentJson;
      }
    } else {
      if (
        initialPage?.contentJson &&
        Array.isArray(initialPage.contentJson) &&
        initialPage.contentJson.length > 0
      ) {
        return initialPage.contentJson;
      }
    }
    return [createDefaultHeroSection(), createDefaultBenefitsSection()];
  };

  const [sections, setSections] = useState<PageSection[]>(initialSections);

  // Undo / Redo history
  const [history, setHistory] = useState<PageSection[][]>([initialSections()]);
  const [historyIndex, setHistoryIndex] = useState(0);

  function pushHistoryState(newSections: PageSection[]) {
    setHistory((prev) => {
      const upToCurrent = prev.slice(0, historyIndex + 1);
      return [...upToCurrent, newSections];
    });
    setHistoryIndex((prev) => prev + 1);
    setSections(newSections);
  }

  function handleUndo() {
    if (historyIndex > 0) {
      const nextIdx = historyIndex - 1;
      setHistoryIndex(nextIdx);
      const snapshot = history[nextIdx];
      if (snapshot) setSections(snapshot);
      toast('Action annulée', 'info');
    }
  }

  function handleRedo() {
    if (historyIndex < history.length - 1) {
      const nextIdx = historyIndex + 1;
      setHistoryIndex(nextIdx);
      const snapshot = history[nextIdx];
      if (snapshot) setSections(snapshot);
      toast('Action rétablie', 'info');
    }
  }

  // Keyboard shortcut listener for Ctrl+Z and Ctrl+Y
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        e.preventDefault();
        handleRedo();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [historyIndex, history]);

  // Editor states
  const [deviceMode, setDeviceMode] = useState<DeviceMode>('desktop');
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [leftTab, setLeftTab] = useState<'ADD' | 'PRESETS' | 'LAYERS' | 'SEO'>('ADD');
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);

  // SEO
  const [seoTitle, setSeoTitle] = useState(
    initialPage?.seoMetaJson?.title || initialPage?.name || '',
  );
  const [seoDesc, setSeoDesc] = useState(initialPage?.seoMetaJson?.description || '');

  // Saving & Publishing
  const [saving, setSaving] = useState(false);
  const [lastSavedTime, setLastSavedTime] = useState<string>('À l’instant');
  const [isPublished, setIsPublished] = useState<boolean>(initialPage?.isPublished ?? false);
  const [previewMode, setPreviewMode] = useState(false);
  const [showPublishModal, setShowPublishModal] = useState(false);

  // Domain modal state
  const [showDomainModal, setShowDomainModal] = useState(false);
  const [domains, setDomains] = useState<Array<{ id: string; hostname: string }>>([]);
  const [selectedDomainId, setSelectedDomainId] = useState<string>(
    initialPage?.project?.domainId || '',
  );
  const [connectingDomain, setConnectingDomain] = useState(false);

  // Load available domains for domain connection
  useEffect(() => {
    if (showDomainModal) {
      api<{ items: Array<{ id: string; hostname: string }> }>('/api/syncrolum/sites/domains')
        .then((res) => setDomains(res.items || []))
        .catch(() => {});
    }
  }, [showDomainModal]);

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
      const payload: Record<string, any> = {
        seoMetaJson: { title: seoTitle, description: seoDesc },
        isPublished,
      };

      if (activeVariant === 'B') {
        payload.variationContentJson = sections;
      } else {
        payload.contentJson = sections;
      }

      await api(`/api/syncrolum/sites/pages/${initialPage.id}`, {
        method: 'PATCH',
        body: payload,
      });

      const now = new Date();
      setLastSavedTime(
        `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`,
      );
      if (manual) {
        toast('Page enregistrée avec succès !', 'success');
      }
    } catch {
      if (manual) toast('Erreur lors de l’enregistrement', 'error');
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
      if (nextStatus) {
        setShowPublishModal(true);
        toast('Page publiée en ligne !', 'success');
      } else {
        toast('Page repassée en brouillon', 'info');
      }
    } catch {
      setIsPublished(!nextStatus);
      toast('Erreur lors de la publication', 'error');
    }
  }

  async function handleConnectDomain(e: React.FormEvent) {
    e.preventDefault();
    if (!initialPage.projectId) return;
    setConnectingDomain(true);
    try {
      await api(`/api/syncrolum/sites/projects/${initialPage.projectId}`, {
        method: 'PATCH',
        body: { domainId: selectedDomainId || null },
      });
      setShowDomainModal(false);
      toast('Domaine personnalisé connecté au projet !', 'success');
    } catch {
      toast('Erreur lors de la liaison du domaine', 'error');
    } finally {
      setConnectingDomain(false);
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
      pushHistoryState([createDefaultHeroSection()]);
      return;
    }

    const defaultText =
      type === 'HEADING'
        ? 'Nouveau Titre Accrocheur'
        : type === 'SUBHEADING'
          ? 'Sous-titre explicatif détaillant votre offre'
          : type === 'BUTTON'
            ? 'Cliquez ici pour commander'
            : type === 'COUNTDOWN'
              ? 'Offre spéciale à durée limitée'
              : type === 'PROGRESS_BAR'
                ? 'Étape 1 sur 3 — Progression'
                : type === 'FORM'
                  ? 'Formulaire de capture'
                  : type === 'PRODUCT_CARD'
                    ? 'Pack Signature Pro'
                    : 'Nouveau paragraphe de contenu explicatif.';

    const newEl: PageElement = {
      id: `el_${Date.now().toString(36)}`,
      type,
      props: {
        text: defaultText,
        buttonUrl: '#',
        textAlign: 'center',
        color: '#0f172a',
        backgroundColor: '#0d9488',
        progressPct: 65,
        videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      },
    };

    const copy = [...sections];
    const targetSec = copy[0];
    if (targetSec && targetSec.rows[0] && targetSec.rows[0].columns[0]) {
      targetSec.rows[0].columns[0].elements.push(newEl);
      pushHistoryState(copy);
      setSelectedElementId(newEl.id);
      toast(`Élément ${type} ajouté`, 'success');
    }
  }

  // Add Section Preset
  function addPreset(presetType: 'HERO' | 'BENEFITS' | 'PRODUCTS' | 'THANK_YOU') {
    let newSec: PageSection;
    if (presetType === 'HERO') newSec = createDefaultHeroSection();
    else if (presetType === 'BENEFITS') newSec = createDefaultBenefitsSection();
    else if (presetType === 'PRODUCTS') newSec = createDefaultProductsSection();
    else newSec = createDefaultThankYouSection();

    pushHistoryState([...sections, newSec]);
    setSelectedSectionId(newSec.id);
    toast('Section ajoutée au canevas', 'success');
  }

  // Section actions
  function moveSection(index: number, direction: 'UP' | 'DOWN') {
    const targetIndex = direction === 'UP' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sections.length) return;
    const copy = [...sections];
    const [moved] = copy.splice(index, 1);
    if (moved) {
      copy.splice(targetIndex, 0, moved);
      pushHistoryState(copy);
    }
  }

  function duplicateSection(id: string) {
    const secIndex = sections.findIndex((s) => s.id === id);
    if (secIndex === -1) return;
    const original = sections[secIndex];
    if (!original) return;
    const clonedSec: PageSection = JSON.parse(JSON.stringify(original));
    clonedSec.id = `sec_${Math.random().toString(36).slice(2, 9)}`;
    clonedSec.rows.forEach((r: any) => {
      r.id = `row_${Math.random().toString(36).slice(2, 9)}`;
      r.columns.forEach((c: any) => {
        c.id = `col_${Math.random().toString(36).slice(2, 9)}`;
        c.elements.forEach((el: any) => {
          el.id = `el_${Math.random().toString(36).slice(2, 9)}`;
        });
      });
    });
    const copy = [...sections];
    copy.splice(secIndex + 1, 0, clonedSec);
    pushHistoryState(copy);
    toast('Section dupliquée', 'success');
  }

  function removeSection(id: string) {
    const next = sections.filter((s) => s.id !== id);
    pushHistoryState(next);
    if (selectedSectionId === id) setSelectedSectionId(null);
    toast('Section supprimée', 'info');
  }

  // Remove element
  function removeElement(id: string) {
    const next = sections.map((s: any) => ({
      ...s,
      rows: s.rows.map((r: any) => ({
        ...r,
        columns: r.columns.map((c: any) => ({
          ...c,
          elements: c.elements.filter((el: any) => el.id !== id),
        })),
      })),
    }));
    pushHistoryState(next);
    if (selectedElementId === id) setSelectedElementId(null);
    toast('Élément supprimé', 'info');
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

  const publicUrl = initialPage.project?.domain
    ? `https://${initialPage.project.domain.hostname}${initialPage.path || ''}`
    : `${typeof window !== 'undefined' ? window.location.origin : ''}/s/${initialPage.project?.slug || 'site'}${initialPage.path || ''}`;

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
              {initialPage.isSplitTestEnabled && (
                <span className="rounded bg-teal-100 text-teal-800 text-[10px] px-1.5 py-0.5 font-bold">
                  Variante {activeVariant}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
              <span
                className={`h-1.5 w-1.5 rounded-full ${saving ? 'bg-amber-500 animate-ping' : 'bg-emerald-500'}`}
              />
              <span>{saving ? 'Sauvegarde en cours…' : `Sauvegardé auto à ${lastSavedTime}`}</span>
            </div>
          </div>
        </div>

        {/* Center: Device Viewport Switcher & Undo/Redo */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              disabled={historyIndex <= 0}
              onClick={handleUndo}
              className={`p-1.5 rounded-lg transition ${
                historyIndex > 0
                  ? 'text-slate-700 hover:bg-white'
                  : 'text-slate-300 cursor-not-allowed'
              }`}
              title="Annuler (Ctrl+Z)"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={historyIndex >= history.length - 1}
              onClick={handleRedo}
              className={`p-1.5 rounded-lg transition ${
                historyIndex < history.length - 1
                  ? 'text-slate-700 hover:bg-white'
                  : 'text-slate-300 cursor-not-allowed'
              }`}
              title="Rétablir (Ctrl+Y)"
            >
              <Redo2 className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setDeviceMode('desktop')}
              className={`p-1.5 rounded-lg transition ${
                deviceMode === 'desktop'
                  ? 'bg-white text-teal-700 shadow-2xs font-bold'
                  : 'text-slate-400 hover:text-slate-700'
              }`}
              title="Bureau (100%)"
            >
              <Monitor className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setDeviceMode('tablet')}
              className={`p-1.5 rounded-lg transition ${
                deviceMode === 'tablet'
                  ? 'bg-white text-teal-700 shadow-2xs font-bold'
                  : 'text-slate-400 hover:text-slate-700'
              }`}
              title="Tablette (768px)"
            >
              <Tablet className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setDeviceMode('mobile')}
              className={`p-1.5 rounded-lg transition ${
                deviceMode === 'mobile'
                  ? 'bg-white text-teal-700 shadow-2xs font-bold'
                  : 'text-slate-400 hover:text-slate-700'
              }`}
              title="Mobile (375px)"
            >
              <Smartphone className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Right Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowDomainModal(true)}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-2xs"
            title="Connecter un nom de domaine"
          >
            <Globe className="h-4 w-4 text-teal-600" />
            <span>Domaine</span>
          </button>

          <button
            type="button"
            onClick={() => setPreviewMode(!previewMode)}
            className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold transition ${
              previewMode
                ? 'bg-teal-50 text-teal-700 border-teal-300'
                : 'bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Eye className="h-4 w-4" />
            <span>{previewMode ? 'Éditer' : 'Aperçu'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSave(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-2xs"
          >
            <Save className="h-4 w-4 text-teal-600" />
            <span>Sauvegarder</span>
          </button>

          <button
            type="button"
            onClick={handleTogglePublish}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold text-white transition shadow-2xs ${
              isPublished ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-teal-600 hover:bg-teal-700'
            }`}
          >
            <Check className="h-4 w-4" />
            <span>{isPublished ? 'En ligne' : 'Publier'}</span>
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
                    leftTab === t.id
                      ? 'bg-white text-teal-800 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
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
                      Éléments de contenu
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { type: 'HEADING', label: 'Titre H1', icon: Type },
                        { type: 'SUBHEADING', label: 'Sous-titre', icon: Type },
                        { type: 'PARAGRAPH', label: 'Paragraphe', icon: FileText },
                        { type: 'BUTTON', label: 'Bouton CTA', icon: MousePointer },
                        { type: 'IMAGE', label: 'Image', icon: ImageIcon },
                        { type: 'VIDEO', label: 'Vidéo VSL', icon: Video },
                        { type: 'COUNTDOWN', label: 'Compteur', icon: Clock },
                        { type: 'PROGRESS_BAR', label: 'Progression', icon: Percent },
                        { type: 'FORM', label: 'Formulaire', icon: FileSpreadsheet },
                        { type: 'PRODUCT_CARD', label: 'Produit', icon: ShoppingBag },
                      ].map((el) => {
                        const Icon = el.icon;
                        return (
                          <button
                            key={el.type}
                            type="button"
                            onClick={() => addElementToFirstColumn(el.type as any)}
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
                    {
                      type: 'HERO',
                      label: 'Section Héros & Accroche',
                      desc: 'Titre, sous-titre et bouton CTA',
                    },
                    {
                      type: 'BENEFITS',
                      label: 'Grille de Bénéfices (3 col)',
                      desc: 'Piliers de votre opportunité',
                    },
                    {
                      type: 'PRODUCTS',
                      label: 'Catalogue & Bon de commande',
                      desc: 'Produits avec prix XOF',
                    },
                    {
                      type: 'THANK_YOU',
                      label: 'Page de Remerciement',
                      desc: 'Validation et instructions',
                    },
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
                    Arborescence des sections ({sections.length})
                  </span>
                  {sections.map((sec, idx) => (
                    <div
                      key={sec.id}
                      onClick={() => setSelectedSectionId(sec.id)}
                      className={`p-2.5 rounded-lg border text-xs cursor-pointer flex items-center justify-between transition ${
                        selectedSectionId === sec.id
                          ? 'border-teal-600 bg-teal-50 text-teal-900 font-bold'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span className="truncate">
                        Section {idx + 1} : {sec.name || 'Contenu'}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveSection(idx, 'UP');
                          }}
                          disabled={idx === 0}
                          className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                          title="Monter"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveSection(idx, 'DOWN');
                          }}
                          disabled={idx === sections.length - 1}
                          className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                          title="Descendre"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            duplicateSection(sec.id);
                          }}
                          className="p-1 text-slate-400 hover:text-slate-700"
                          title="Dupliquer"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeSection(sec.id);
                          }}
                          className="p-1 text-slate-400 hover:text-rose-600"
                          title="Supprimer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {leftTab === 'SEO' && (
                <div className="space-y-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Titre SEO (Balise Title)
                    </label>
                    <input
                      type="text"
                      value={seoTitle}
                      onChange={(e) => setSeoTitle(e.target.value)}
                      placeholder="Ex: Formation Duplication MLM 2026 | Syncrolum"
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Description (Meta Description)
                    </label>
                    <textarea
                      rows={4}
                      value={seoDesc}
                      onChange={(e) => setSeoDesc(e.target.value)}
                      placeholder="Ex: Découvrez la méthode étape par étape pour automatiser vos recrutements en Afrique..."
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-teal-500"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400">
                    Ces métadonnées sont automatiquement indexées par Google et partagées lors des
                    envois sur WhatsApp et Facebook.
                  </p>
                </div>
              )}
            </div>
          </aside>
        )}

        {/* ───────── CENTRAL CANVAS ───────── */}
        <main className="flex-1 bg-slate-200/60 overflow-y-auto p-4 md:p-8 flex justify-center">
          <div
            className={`transition-all duration-300 bg-white rounded-2xl shadow-md min-h-[600px] flex flex-col ${canvasWidth} overflow-hidden`}
          >
            {sections.map((sec, secIdx) => (
              <section
                key={sec.id}
                onClick={() => setSelectedSectionId(sec.id)}
                style={{
                  backgroundColor: sec.styles?.backgroundColor || '#ffffff',
                  paddingTop: sec.styles?.paddingTop || '48px',
                  paddingBottom: sec.styles?.paddingBottom || '48px',
                }}
                className={`relative group transition ${
                  selectedSectionId === sec.id && !previewMode
                    ? 'ring-2 ring-teal-500 ring-inset'
                    : ''
                }`}
              >
                {/* Floating Section Toolbar */}
                {!previewMode && (
                  <div className="absolute top-2 right-2 hidden group-hover:flex items-center gap-1 bg-slate-900/80 text-white rounded-lg px-2 py-1 text-[10px] z-10">
                    <span className="font-bold text-teal-300">{sec.name || 'Section'}</span>
                    <button
                      type="button"
                      onClick={() => moveSection(secIdx, 'UP')}
                      disabled={secIdx === 0}
                      className="hover:text-teal-300 p-0.5 disabled:opacity-30"
                      title="Monter"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSection(secIdx, 'DOWN')}
                      disabled={secIdx === sections.length - 1}
                      className="hover:text-teal-300 p-0.5 disabled:opacity-30"
                      title="Descendre"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateSection(sec.id)}
                      className="hover:text-teal-300 p-0.5"
                      title="Dupliquer"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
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
                            const textResolved = resolveCustomValues(el.props.text || '', {
                              'contact.name': 'Amadou Koné',
                              'contact.email': 'amadou@example.com',
                              'custom_values.company_name': 'Syncrolum Pro',
                              'custom_values.phone': '+225 07 00 00 00',
                            });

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

                                {el.type === 'SUBHEADING' && (
                                  <h3
                                    style={{
                                      textAlign: (el.props.textAlign as any) || 'center',
                                      color: el.props.color || '#334155',
                                    }}
                                    className="text-lg md:text-xl font-bold tracking-tight"
                                  >
                                    {textResolved}
                                  </h3>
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

                                {el.type === 'IMAGE' && (
                                  <div
                                    style={{ textAlign: (el.props.textAlign as any) || 'center' }}
                                  >
                                    <div className="inline-block rounded-xl border border-slate-200 bg-slate-50 p-6 text-slate-400">
                                      <ImageIcon className="h-10 w-10 mx-auto text-teal-600 mb-1" />
                                      <p className="text-[11px] font-semibold text-slate-600">
                                        {el.props.imageUrl
                                          ? el.props.imageUrl
                                          : 'Image illustrative'}
                                      </p>
                                    </div>
                                  </div>
                                )}

                                {el.type === 'VIDEO' && (
                                  <div className="rounded-2xl border border-slate-200 bg-slate-900 p-8 text-center text-white space-y-2">
                                    <Video className="h-10 w-10 text-teal-400 mx-auto" />
                                    <p className="font-bold text-sm">
                                      {textResolved || 'Lecteur Vidéo VSL Intégré'}
                                    </p>
                                    <p className="text-[10px] text-slate-400 font-mono">
                                      {el.props.videoUrl || 'https://youtube.com'}
                                    </p>
                                  </div>
                                )}

                                {el.type === 'COUNTDOWN' && (
                                  <div className="p-4 bg-teal-50 rounded-2xl border border-teal-200 text-center">
                                    <span className="text-[10px] font-bold text-teal-800 uppercase tracking-widest">
                                      {textResolved || 'Offre à durée limitée'}
                                    </span>
                                    <div className="flex justify-center gap-4 text-xl font-mono font-bold text-teal-950 mt-1">
                                      <span>02j</span>:<span>14h</span>:<span>45m</span>:
                                      <span>20s</span>
                                    </div>
                                  </div>
                                )}

                                {el.type === 'PROGRESS_BAR' && (
                                  <div className="space-y-1.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                                    <div className="flex justify-between text-xs font-bold text-slate-700">
                                      <span>{textResolved}</span>
                                      <span className="text-teal-700">
                                        {el.props.progressPct || 65}%
                                      </span>
                                    </div>
                                    <div className="h-2.5 w-full bg-slate-200 rounded-full overflow-hidden">
                                      <div
                                        className="h-full bg-teal-600 rounded-full"
                                        style={{ width: `${el.props.progressPct || 65}%` }}
                                      />
                                    </div>
                                  </div>
                                )}

                                {el.type === 'FORM' && (
                                  <div className="p-5 rounded-2xl border border-teal-200 bg-teal-50/30 space-y-3">
                                    <h4 className="font-bold text-slate-900 text-xs text-center">
                                      {textResolved}
                                    </h4>
                                    <div className="space-y-2">
                                      <input
                                        type="text"
                                        disabled
                                        placeholder="Votre Prénom"
                                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-500"
                                      />
                                      <input
                                        type="email"
                                        disabled
                                        placeholder="Votre Email"
                                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-500"
                                      />
                                      <input
                                        type="tel"
                                        disabled
                                        placeholder="Numéro WhatsApp (+225...)"
                                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-500"
                                      />
                                    </div>
                                    <button
                                      type="button"
                                      disabled
                                      className="w-full py-2 rounded-lg bg-teal-600 text-white font-bold text-xs"
                                    >
                                      Valider et Continuer →
                                    </button>
                                  </div>
                                )}

                                {el.type === 'PRODUCT_CARD' && (
                                  <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-3">
                                    <span className="rounded bg-teal-50 text-teal-700 text-[10px] font-bold px-2 py-0.5 border border-teal-200">
                                      Produit Rattaché
                                    </span>
                                    <h4 className="font-bold text-slate-900 text-sm">
                                      {textResolved}
                                    </h4>
                                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                                      <span className="text-base font-extrabold text-teal-700">
                                        25 000 XOF
                                      </span>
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

        {/* ───────── RIGHT INSPECTOR (col-span-3) ───────── */}
        {!previewMode && (
          <aside
            className={`w-72 border-l border-slate-200 bg-white flex flex-col shrink-0 z-20 transition-all duration-200 ${
              rightOpen ? 'translate-x-0' : 'translate-x-full absolute right-0 h-full'
            }`}
          >
            <div className="p-3 border-b border-slate-200 bg-slate-50 font-bold text-xs text-slate-800 flex items-center justify-between">
              <span>Inspecteur & Propriétés</span>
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

                  {activeElement.type === 'BUTTON' && (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Lien du bouton (URL)
                      </label>
                      <input
                        type="text"
                        value={activeElement.props.buttonUrl || ''}
                        onChange={(e) => updateActiveElementProp('buttonUrl', e.target.value)}
                        placeholder="https://... ou #order"
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-teal-500 font-mono"
                      />
                    </div>
                  )}

                  {activeElement.type === 'VIDEO' && (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">URL de la vidéo</label>
                      <input
                        type="url"
                        value={activeElement.props.videoUrl || ''}
                        onChange={(e) => updateActiveElementProp('videoUrl', e.target.value)}
                        placeholder="https://youtube.com/..."
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-teal-500 font-mono"
                      />
                    </div>
                  )}

                  {activeElement.type === 'PROGRESS_BAR' && (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Pourcentage ({activeElement.props.progressPct || 65}%)
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={activeElement.props.progressPct || 65}
                        onChange={(e) =>
                          updateActiveElementProp('progressPct', Number(e.target.value))
                        }
                        className="w-full accent-teal-600"
                      />
                    </div>
                  )}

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
                      <span className="font-mono text-slate-600">
                        {activeElement.props.color || '#0f172a'}
                      </span>
                    </div>
                  </div>

                  {/* Variables dynamiques */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                    <p className="font-bold text-slate-800 text-[11px]">
                      Variables de personnalisation
                    </p>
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
                    <label className="block font-bold text-slate-700 mb-1">
                      Espacement vertical (Padding)
                    </label>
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

      {/* ───────── Modal: Connect Domain ───────── */}
      <Modal
        open={showDomainModal}
        onClose={() => setShowDomainModal(false)}
        title="Connecter un nom de domaine"
        maxWidth="md"
      >
        <form onSubmit={handleConnectDomain} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Sélectionner le domaine</label>
            <select
              value={selectedDomainId}
              onChange={(e) => setSelectedDomainId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500"
            >
              <option value="">Sous-domaine par défaut Syncrolum</option>
              {domains.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.hostname}
                </option>
              ))}
            </select>
          </div>
          <p className="text-[11px] text-slate-500">
            Pour ajouter un nouveau domaine (ex: votresite.com), rendez-vous dans l’onglet «
            Paramètres / Domaines » de Syncrolum.
          </p>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowDomainModal(false)}
              className="rounded-lg border border-slate-200 px-3.5 py-2 font-semibold text-slate-700"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={connectingDomain}
              className="rounded-lg bg-teal-600 px-4 py-2 font-bold text-white hover:bg-teal-700"
            >
              {connectingDomain ? 'Liaison…' : 'Confirmer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ───────── Modal: Publish Confirmation ───────── */}
      <Modal
        open={showPublishModal}
        onClose={() => setShowPublishModal(false)}
        title="Votre page est en ligne ! 🎉"
        maxWidth="md"
      >
        <div className="space-y-4 text-xs">
          <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-900 space-y-1">
            <p className="font-bold text-sm">Félicitations, votre page est accessible au public.</p>
            <p className="text-[11px] text-emerald-700">
              Partagez ce lien dans vos campagnes publicitaires, emails ou publications WhatsApp.
            </p>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">URL publique</label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={publicUrl}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700 font-mono text-xs select-all"
              />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(publicUrl);
                  toast('URL copiée dans le presse-papiers !', 'success');
                }}
                className="shrink-0 rounded-lg bg-teal-600 px-3 py-2 font-bold text-white hover:bg-teal-700 shadow-2xs"
              >
                Copier
              </button>
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <a
              href={publicUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3.5 py-2 font-bold text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Visiter le site
            </a>
            <button
              type="button"
              onClick={() => setShowPublishModal(false)}
              className="rounded-lg bg-teal-600 px-4 py-2 font-bold text-white hover:bg-teal-700"
            >
              Terminé
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
