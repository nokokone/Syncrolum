'use client';

import { useState, useRef, useEffect, useMemo, forwardRef, useImperativeHandle } from 'react';
import {
  Monitor,
  Tablet,
  Smartphone,
  RefreshCw,
  ExternalLink,
  Layers,
  AlertTriangle,
  Wand2,
  Undo2,
  Redo2,
  Check,
  MousePointer2,
  Eye,
  Loader2,
} from 'lucide-react';
import { SandboxBundler } from '@/lib/ai-studio/creation-engine/sandbox-bundler';
import type { SelectedVisualNode } from './AIStudioInspector';

export type ViewportMode = 'desktop' | 'tablet' | 'mobile';

export interface CanvasPage {
  id: string;
  title: string;
  slug: string;
  path?: string;
  isHomePage: boolean;
  layoutTreeJson?: any;
  contentJson?: any;
  sections?: any[];
}

export interface AIStudioCanvasHandle {
  updateNodeContent: (
    nodeId: string,
    updates: {
      text?: string | undefined;
      href?: string | undefined;
      src?: string | undefined;
      alt?: string | undefined;
    },
  ) => void;
  updateNodeStyle: (nodeId: string, styles: Record<string, string>) => void;
}

export const AIStudioCanvas = forwardRef<
  AIStudioCanvasHandle,
  {
    pages: CanvasPage[];
    files?: Array<{
      path?: string;
      filePath?: string;
      content: string;
      language?: string;
      fileType?: string;
    }>;
    activePageSlug: string;
    onSelectPage: (slugOrPath: string) => void;
    designDna?: any;
    onNodeSelected: (node: SelectedVisualNode | null) => void;
    selectedNodeId: string | null;
    onFixRuntimeError?: (errorMessage: string) => void;
    canUndo?: boolean;
    canRedo?: boolean;
    onUndo?: () => void;
    onRedo?: () => void;
    saveStatus?: 'saved' | 'saving' | 'unsaved';
    onInlineTextChanged?: (nodeId: string, newText: string) => void;
  }
>(function AIStudioCanvas(
  {
    pages,
    files = [],
    activePageSlug,
    onSelectPage,
    designDna,
    onNodeSelected,
    selectedNodeId,
    onFixRuntimeError,
    canUndo = false,
    canRedo = false,
    onUndo,
    onRedo,
    saveStatus = 'saved',
    onInlineTextChanged,
  },
  ref,
) {
  const [viewport, setViewport] = useState<ViewportMode>('desktop');
  const [isEditMode, setIsEditMode] = useState<boolean>(true);
  const [isReloading, setIsReloading] = useState(false);
  const [runtimeError, setRuntimeError] = useState<{
    message: string;
    source?: string;
    lineno?: number;
  } | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Déterminer la page active
  const activePage =
    pages.find((p) => p.slug === activePageSlug || p.path === activePageSlug) || pages[0];
  const activePath =
    activePage?.path || (activePage?.isHomePage ? '/' : `/${activePage?.slug || ''}`);

  // Assemblage sécurisé HTML avec le SandboxBundler
  const bundledHtml = useMemo(() => {
    return SandboxBundler.bundle({
      pages: pages as any,
      files: files as any,
      activePath,
      designDna,
    });
  }, [pages, files, activePath, designDna]);

  // Envoi d'ordres à l'iframe via postMessage
  useImperativeHandle(ref, () => ({
    updateNodeContent: (nodeId, updates) => {
      if (iframeRef.current?.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          {
            type: 'UPDATE_NODE_CONTENT',
            nodeId,
            content: updates,
          },
          '*',
        );
      }
    },
    updateNodeStyle: (nodeId, styles) => {
      if (iframeRef.current?.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          {
            type: 'UPDATE_NODE_STYLE',
            nodeId,
            styles,
          },
          '*',
        );
      }
    },
  }));

  // Synchroniser le mode édition avec l'iframe dès qu'il change ou que l'iframe charge
  const syncEditModeWithIframe = (enabled: boolean) => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        {
          type: 'TOGGLE_EDIT_MODE',
          enabled,
        },
        '*',
      );
    }
  };

  useEffect(() => {
    syncEditModeWithIframe(isEditMode);
  }, [isEditMode]);

  // Synchroniser la sélection active vers l'iframe
  useEffect(() => {
    if (selectedNodeId && iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        {
          type: 'SELECT_NODE',
          nodeId: selectedNodeId,
        },
        '*',
      );
    }
  }, [selectedNodeId]);

  // Écoute des messages émis par l'iframe sandboxée
  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (!event.data || typeof event.data !== 'object') return;

      // 1. Erreur runtime JS capturée dans l'iframe
      if (event.data.type === 'SYNCROLUM_RUNTIME_ERROR' && event.data.error) {
        setRuntimeError({
          message: event.data.error.message || 'Erreur d’exécution JavaScript inconnue',
          source: event.data.error.source,
          lineno: event.data.error.lineno,
        });
      }

      // 2. Navigation interne initiée dans l'iframe (#/services ou lien)
      if (event.data.type === 'SYNCROLUM_PAGE_CHANGED' && event.data.path) {
        const found = pages.find(
          (p) => (p.path || (p.isHomePage ? '/' : `/${p.slug}`)) === event.data.path,
        );
        if (found) {
          onSelectPage(found.slug);
        }
      }

      // 3. Clic / Sélection d'un élément pour le Visual Builder
      if (event.data.type === 'SYNCROLUM_NODE_CLICKED' || event.data.type === 'NODE_SELECTED') {
        onNodeSelected({
          id: event.data.nodeId,
          tag: event.data.tag || 'DIV',
          text: event.data.text || '',
          classes: event.data.classes || '',
        });
      }

      // 4. Édition de texte directe dans l'iframe (contenteditable)
      if (event.data.type === 'INLINE_TEXT_CHANGED' && event.data.nodeId) {
        onInlineTextChanged?.(event.data.nodeId, event.data.newText || '');
      }

      // 5. Iframe prête : ré-appliquer le mode édition
      if (event.data.type === 'IFRAME_READY') {
        syncEditModeWithIframe(isEditMode);
      }
    }

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [pages, onSelectPage, onNodeSelected, onInlineTextChanged, isEditMode]);

  // Navigation déclenchée depuis le sélecteur parent vers l'iframe
  const handlePageChange = (targetSlugOrPath: string) => {
    onSelectPage(targetSlugOrPath);
    const targetPage = pages.find(
      (p) => p.slug === targetSlugOrPath || p.path === targetSlugOrPath,
    );
    const targetPath =
      targetPage?.path || (targetPage?.isHomePage ? '/' : `/${targetPage?.slug || ''}`);

    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        {
          type: 'SYNCROLUM_NAVIGATE_PAGE',
          path: targetPath,
        },
        '*',
      );
    }
  };

  const handleRefresh = () => {
    setIsReloading(true);
    setRuntimeError(null);
    if (iframeRef.current) {
      const currentSrcDoc = iframeRef.current.srcdoc;
      iframeRef.current.srcdoc = '';
      setTimeout(() => {
        if (iframeRef.current) {
          iframeRef.current.srcdoc = currentSrcDoc;
          setIsReloading(false);
          syncEditModeWithIframe(isEditMode);
        }
      }, 250);
    } else {
      setIsReloading(false);
    }
  };

  const handleOpenInNewTab = () => {
    const blob = new Blob([bundledHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  };

  // Dimensions selon le viewport
  const viewportWidthClass = {
    desktop: 'w-full max-w-full',
    tablet: 'w-[768px] shadow-2xl rounded-2xl border-4 border-slate-300 my-4',
    mobile: 'w-[375px] shadow-2xl rounded-3xl border-8 border-slate-800 my-6',
  }[viewport];

  return (
    <div className="flex h-full flex-col bg-slate-100 overflow-hidden">
      {/* Barre d'outils d'aperçu & Visual Builder */}
      <div className="flex h-12 items-center justify-between border-b border-slate-200 bg-white px-3 sm:px-4 shrink-0 shadow-2xs gap-2">
        {/* Sélecteur de page & Statut de sauvegarde */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider hidden sm:flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-teal-600" />
            Page :
          </span>
          <select
            value={activePageSlug || pages[0]?.slug}
            onChange={(e) => handlePageChange(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800 focus:border-teal-500 focus:outline-none"
          >
            {pages.map((p) => {
              const pathDisplay = p.path || (p.isHomePage ? '/' : `/${p.slug}`);
              return (
                <option key={p.id} value={p.slug}>
                  {p.title} ({pathDisplay}) {p.isHomePage ? '★ Accueil' : ''}
                </option>
              );
            })}
          </select>

          {/* Indicateur de sauvegarde */}
          <div className="hidden md:flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border bg-slate-50 text-slate-600 border-slate-200">
            {saveStatus === 'saving' ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin text-teal-600" />
                <span className="text-teal-700 font-semibold">Enregistrement...</span>
              </>
            ) : saveStatus === 'unsaved' ? (
              <>
                <div className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                <span className="text-amber-700">Modifications non sauvées</span>
              </>
            ) : (
              <>
                <Check className="h-3 w-3 text-emerald-600" />
                <span className="text-slate-600">Sauvegardé</span>
              </>
            )}
          </div>
        </div>

        {/* Boutons Undo / Redo & Mode Édition Visuelle */}
        <div className="flex items-center gap-1 sm:gap-2">
          {/* Undo / Redo */}
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title="Annuler (Ctrl+Z)"
              className={`flex h-7 w-7 items-center justify-center rounded-md transition ${
                canUndo
                  ? 'text-slate-700 hover:bg-white hover:shadow-2xs'
                  : 'text-slate-300 cursor-not-allowed'
              }`}
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title="Rétablir (Ctrl+Y)"
              className={`flex h-7 w-7 items-center justify-center rounded-md transition ${
                canRedo
                  ? 'text-slate-700 hover:bg-white hover:shadow-2xs'
                  : 'text-slate-300 cursor-not-allowed'
              }`}
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Switch Mode Édition / Aperçu */}
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setIsEditMode(true)}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold transition-all ${
                isEditMode
                  ? 'bg-teal-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MousePointer2 className="h-3 w-3" />
              <span>Édition</span>
            </button>
            <button
              type="button"
              onClick={() => setIsEditMode(false)}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold transition-all ${
                !isEditMode
                  ? 'bg-white text-teal-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Eye className="h-3 w-3" />
              <span>Aperçu</span>
            </button>
          </div>

          {/* Viewport responsive (Desktop / Tablet / Mobile) */}
          <div className="hidden lg:flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              title="Aperçu Ordinateur"
              className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition ${
                viewport === 'desktop'
                  ? 'bg-white text-teal-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewport('tablet')}
              title="Aperçu Tablette (768px)"
              className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition ${
                viewport === 'tablet'
                  ? 'bg-white text-teal-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Tablet className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              title="Aperçu Mobile (375px)"
              className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition ${
                viewport === 'mobile'
                  ? 'bg-white text-teal-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Boutons d'action : Actualiser & Plein écran */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isReloading}
            title="Actualiser l'aperçu"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isReloading ? 'animate-spin text-teal-600' : ''}`}
            />
          </button>
          <button
            type="button"
            onClick={handleOpenInNewTab}
            title="Ouvrir dans un nouvel onglet"
            className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Ouvrir</span>
          </button>
        </div>
      </div>

      {/* Bannière d'anomalie runtime JS */}
      {runtimeError && (
        <div className="flex items-center justify-between bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-900 shrink-0">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
            <span>
              <strong>Anomalie JS détectée :</strong> {runtimeError.message}
              {runtimeError.lineno ? ` (Ligne ${runtimeError.lineno})` : ''}
            </span>
          </div>
          {onFixRuntimeError && (
            <button
              type="button"
              onClick={() => onFixRuntimeError(runtimeError.message)}
              className="flex items-center gap-1.5 rounded-md bg-teal-600 px-2.5 py-1 text-xs font-semibold text-white shadow-2xs hover:bg-teal-700 transition-colors shrink-0"
            >
              <Wand2 className="h-3 w-3" />
              Corriger avec l&apos;IA
            </button>
          )}
        </div>
      )}

      {/* Cadre de l'Iframe sandboxée */}
      <div className="flex flex-1 items-center justify-center overflow-auto p-2">
        <div className={`h-full transition-all duration-300 flex flex-col ${viewportWidthClass}`}>
          <iframe
            ref={iframeRef}
            key={`${activePath}-${pages.length}`}
            title="Aperçu Sandbox Syncrolum"
            srcDoc={bundledHtml}
            sandbox="allow-scripts allow-forms"
            onLoad={() => syncEditModeWithIframe(isEditMode)}
            className="w-full h-full border-none bg-white transition-opacity duration-200"
          />
        </div>
      </div>
    </div>
  );
});
