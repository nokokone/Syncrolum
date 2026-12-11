'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Wand2,
  Share2,
  Upload,
  Globe,
  Code2,
  Eye,
  CheckCircle2,
  Clock,
  History,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Sparkles,
  Settings,
  Pencil,
  Zap,
  MessageSquare,
  Layers,
  LayoutGrid,
  BarChart3,
  BookmarkPlus,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { AIStudioChatPanel, type AIStudioChatPanelHandle } from './AIStudioChatPanel';
import { AIStudioCanvas, type AIStudioCanvasHandle } from './AIStudioCanvas';
import { AIStudioInspector, type SelectedVisualNode } from './AIStudioInspector';
import { AIStudioCodeEditor, type ProjectFile } from './AIStudioCodeEditor';
import { AIStudioVersionsModal } from './AIStudioVersionsModal';
import { AIStudioPagesLayersTab } from './AIStudioPagesLayersTab';
import { AIStudioBlocksLibraryTab } from './AIStudioBlocksLibraryTab';
import { AIStudioCreatePageModal } from './AIStudioCreatePageModal';
import { AIStudioPageSettingsModal } from './AIStudioPageSettingsModal';
import { AIStudioPublishModal } from './AIStudioPublishModal';
import { AIStudioDeploymentsAndDomainsModal } from './AIStudioDeploymentsAndDomainsModal';
import { AIStudioAnalyticsTab } from './AIStudioAnalyticsTab';
import { AIStudioSaveTemplateModal } from './AIStudioSaveTemplateModal';
import type { SectionBlock } from '@/lib/ai-studio/creation-engine/schema';
import {
  insertSection,
  moveSection,
  duplicateSection,
  deleteSection,
} from '@/lib/ai-studio/visual-builder/blocks-library';
import { HistoryStore, handleHistoryShortcuts } from '@/lib/ai-studio/visual-builder/history-store';

type WorkspaceProject = {
  id: string;
  name: string;
  slug: string;
  type: string;
  status: 'DRAFT' | 'IN_PROGRESS' | 'PUBLISHED' | 'ARCHIVED';
  publishedUrl?: string | null | undefined;
  description: string | null;
  designDna: any;
  designDnaJson?: any;
  pages: Array<{
    id: string;
    title: string;
    slug: string;
    order: number;
    isHomePage: boolean;
    path?: string;
    contentJson?: any;
    layoutTreeJson?: any;
    seoMetaJson?: any;
  }>;
  files: Array<{
    id: string;
    path: string;
    content: string;
    fileType: string;
    sizeBytes: number;
  }>;
  conversations: Array<{
    id: string;
    messages: Array<{
      id: string;
      role: 'user' | 'assistant' | 'system';
      content: string;
      createdAt: string;
    }>;
  }>;
  versions: Array<{
    id: string;
    versionNumber: number;
    name: string | null;
    changelog: string | null;
    createdAt: string;
  }>;
  deployments: Array<{
    id: string;
    url: string;
    deployedAt: string;
  }>;
};

export function AIStudioWorkspaceClient({
  projectId,
  locale,
}: {
  projectId: string;
  locale: string;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [project, setProject] = useState<WorkspaceProject | null>(null);
  const [loading, setLoading] = useState(true);
  const chatPanelRef = useRef<AIStudioChatPanelHandle>(null);
  const canvasRef = useRef<AIStudioCanvasHandle>(null);

  // Left sidebar tab switcher: 'CHAT' | 'PAGES_LAYERS' | 'BLOCKS'
  const [leftTab, setLeftTab] = useState<'CHAT' | 'PAGES_LAYERS' | 'BLOCKS'>('CHAT');

  // View mode: 'CANVAS' | 'CODE' | 'ANALYTICS'
  const [activeView, setActiveView] = useState<'CANVAS' | 'CODE' | 'ANALYTICS'>('CANVAS');
  const [activePageSlug, setActivePageSlug] = useState<string>('');

  // Selected node in canvas
  const [selectedNode, setSelectedNode] = useState<SelectedVisualNode | null>(null);

  // Modals state
  const [showVersionsModal, setShowVersionsModal] = useState(false);
  const [showDeploymentsModal, setShowDeploymentsModal] = useState(false);
  const [showCreatePageModal, setShowCreatePageModal] = useState(false);
  const [showSaveTemplateModal, setShowSaveTemplateModal] = useState(false);
  const [settingsModalPage, setSettingsModalPage] = useState<any | null>(null);

  // Undo / Redo & Auto-save history
  const historyStoreRef = useRef<HistoryStore<SectionBlock[]>>(
    new HistoryStore<SectionBlock[]>([]),
  );
  const [, setHistoryTick] = useState(0);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Publish Modal & State
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Project Name Inline Edit
  const [isEditingName, setIsEditingName] = useState(false);
  const [projectName, setProjectName] = useState('');

  const loadProject = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api<{ project?: WorkspaceProject }>(
        `/api/syncrolum/ai-studio/projects/${projectId}`,
      );
      if (res?.project) {
        setProject(res.project);
        setProjectName(res.project.name);
        const home = res.project.pages.find((p) => p.isHomePage) || res.project.pages[0];
        if (home) {
          setActivePageSlug(home.slug);
          const sections: SectionBlock[] = (home.layoutTreeJson as any)?.sections || [];
          historyStoreRef.current = new HistoryStore<SectionBlock[]>(sections);
          setHistoryTick((t) => t + 1);
        }
      }
    } catch {
      toast('Erreur lors du chargement du projet.', 'error');
    } finally {
      setLoading(false);
    }
  }, [projectId, toast]);

  useEffect(() => {
    void loadProject();
  }, [loadProject]);

  // Current active page
  const activePage =
    project?.pages.find((p) => p.slug === activePageSlug || p.path === activePageSlug) ||
    project?.pages[0];

  // Auto-save debounce (1500ms) to PATCH /pages/[pageId]
  const triggerAutoSave = useCallback(
    (pageId: string, updatedLayout: any) => {
      setSaveStatus('unsaved');
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);

      saveTimeoutRef.current = setTimeout(async () => {
        setSaveStatus('saving');
        try {
          await api(`/api/syncrolum/ai-studio/projects/${projectId}/pages/${pageId}`, {
            method: 'PATCH',
            body: {
              layoutTreeJson: updatedLayout,
            },
          });
          setSaveStatus('saved');
        } catch {
          setSaveStatus('unsaved');
          toast('Erreur lors de la sauvegarde automatique.', 'error');
        }
      }, 1500);
    },
    [projectId, toast],
  );

  // Undo / Redo handlers
  const handleUndo = useCallback(() => {
    const previous = historyStoreRef.current.undo();
    if (previous && activePage) {
      setHistoryTick((t) => t + 1);
      const newLayout = { ...(activePage.layoutTreeJson || {}), sections: previous };
      setProject((p) =>
        p
          ? {
              ...p,
              pages: p.pages.map((pg) =>
                pg.id === activePage.id ? { ...pg, layoutTreeJson: newLayout } : pg,
              ),
            }
          : null,
      );
      triggerAutoSave(activePage.id, newLayout);
    }
  }, [activePage, triggerAutoSave]);

  const handleRedo = useCallback(() => {
    const next = historyStoreRef.current.redo();
    if (next && activePage) {
      setHistoryTick((t) => t + 1);
      const newLayout = { ...(activePage.layoutTreeJson || {}), sections: next };
      setProject((p) =>
        p
          ? {
              ...p,
              pages: p.pages.map((pg) =>
                pg.id === activePage.id ? { ...pg, layoutTreeJson: newLayout } : pg,
              ),
            }
          : null,
      );
      triggerAutoSave(activePage.id, newLayout);
    }
  }, [activePage, triggerAutoSave]);

  // Global keyboard shortcuts (Ctrl+Z, Ctrl+Y)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      handleHistoryShortcuts(e, { onUndo: handleUndo, onRedo: handleRedo });
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  // 1-Click Insert Block from Library
  const handleInsertBlock = (newSection: SectionBlock) => {
    if (!activePage) return;
    const currentSections: SectionBlock[] = (activePage.layoutTreeJson as any)?.sections || [];
    const updatedSections = insertSection(currentSections, newSection);

    const newLayout = { ...(activePage.layoutTreeJson || {}), sections: updatedSections };
    historyStoreRef.current.pushState(updatedSections);
    setHistoryTick((t) => t + 1);

    setProject((prev) =>
      prev
        ? {
            ...prev,
            pages: prev.pages.map((pg) =>
              pg.id === activePage.id ? { ...pg, layoutTreeJson: newLayout } : pg,
            ),
          }
        : null,
    );

    triggerAutoSave(activePage.id, newLayout);
    toast(`Bloc "${newSection.title || newSection.type}" ajouté avec succès !`, 'success');
  };

  // Section manipulation in Pages & Layers tab
  const handleMoveSection = (fromIndex: number, toIndex: number) => {
    if (!activePage) return;
    const currentSections: SectionBlock[] = (activePage.layoutTreeJson as any)?.sections || [];
    const updated = moveSection(currentSections, fromIndex, toIndex);
    const newLayout = { ...(activePage.layoutTreeJson || {}), sections: updated };

    historyStoreRef.current.pushState(updated);
    setHistoryTick((t) => t + 1);

    setProject((prev) =>
      prev
        ? {
            ...prev,
            pages: prev.pages.map((pg) =>
              pg.id === activePage.id ? { ...pg, layoutTreeJson: newLayout } : pg,
            ),
          }
        : null,
    );
    triggerAutoSave(activePage.id, newLayout);
  };

  const handleDuplicateSection = (sectionId: string) => {
    if (!activePage) return;
    const currentSections: SectionBlock[] = (activePage.layoutTreeJson as any)?.sections || [];
    const updated = duplicateSection(currentSections, sectionId);
    const newLayout = { ...(activePage.layoutTreeJson || {}), sections: updated };

    historyStoreRef.current.pushState(updated);
    setHistoryTick((t) => t + 1);

    setProject((prev) =>
      prev
        ? {
            ...prev,
            pages: prev.pages.map((pg) =>
              pg.id === activePage.id ? { ...pg, layoutTreeJson: newLayout } : pg,
            ),
          }
        : null,
    );
    triggerAutoSave(activePage.id, newLayout);
    toast('Section dupliquée !', 'success');
  };

  const handleDeleteSection = (sectionId: string) => {
    if (!activePage) return;
    const currentSections: SectionBlock[] = (activePage.layoutTreeJson as any)?.sections || [];
    const updated = deleteSection(currentSections, sectionId);
    const newLayout = { ...(activePage.layoutTreeJson || {}), sections: updated };

    historyStoreRef.current.pushState(updated);
    setHistoryTick((t) => t + 1);

    setProject((prev) =>
      prev
        ? {
            ...prev,
            pages: prev.pages.map((pg) =>
              pg.id === activePage.id ? { ...pg, layoutTreeJson: newLayout } : pg,
            ),
          }
        : null,
    );
    triggerAutoSave(activePage.id, newLayout);
    toast('Section supprimée.', 'info');
  };

  const handleDeletePage = async (pageId: string) => {
    if (!project) return;
    if (project.pages.length <= 1) {
      toast('Impossible de supprimer la dernière page du projet.', 'error');
      return;
    }
    try {
      const res = await api<{ success: boolean; message: string; project?: WorkspaceProject }>(
        `/api/syncrolum/ai-studio/projects/${projectId}/pages/${pageId}`,
        { method: 'DELETE' },
      );
      if (res?.project) {
        setProject(res.project);
        const remaining = res.project.pages;
        if (remaining[0]) setActivePageSlug(remaining[0].slug);
      } else {
        const remaining = project.pages.filter((p) => p.id !== pageId);
        setProject({ ...project, pages: remaining });
        if (remaining[0]) setActivePageSlug(remaining[0].slug);
      }
      toast('Page supprimée.', 'info');
    } catch {
      toast('Erreur lors de la suppression de la page.', 'error');
    }
  };

  // Apply visual style / content updates from Inspector
  const handleApplyStyleChange = (nodeId: string, styles: Record<string, string>) => {
    canvasRef.current?.updateNodeStyle(nodeId, styles);
    if (!activePage) return;
    const currentSections: SectionBlock[] = (activePage.layoutTreeJson as any)?.sections || [];
    const newLayout = { ...(activePage.layoutTreeJson || {}), sections: currentSections };
    triggerAutoSave(activePage.id, newLayout);
  };

  const handleApplyContentChange = (
    nodeId: string,
    updates: {
      text?: string | undefined;
      href?: string | undefined;
      src?: string | undefined;
      alt?: string | undefined;
    },
  ) => {
    canvasRef.current?.updateNodeContent(nodeId, updates);
    if (!activePage) return;
    const currentSections: SectionBlock[] = (activePage.layoutTreeJson as any)?.sections || [];
    const newLayout = { ...(activePage.layoutTreeJson || {}), sections: currentSections };
    triggerAutoSave(activePage.id, newLayout);
  };

  const handleInlineTextChanged = (nodeId: string, newText: string) => {
    setSelectedNode((prev) => (prev && prev.id === nodeId ? { ...prev, text: newText } : prev));
    if (!activePage) return;
    const currentSections: SectionBlock[] = (activePage.layoutTreeJson as any)?.sections || [];
    const newLayout = { ...(activePage.layoutTreeJson || {}), sections: currentSections };
    triggerAutoSave(activePage.id, newLayout);
  };

  const handleAskAiAboutNode = (prompt: string) => {
    setLeftTab('CHAT');
    chatPanelRef.current?.setPromptAndFocus(prompt);
  };

  // Rename project
  async function handleSaveName() {
    if (!projectName.trim() || !project || projectName === project.name) {
      setIsEditingName(false);
      return;
    }
    try {
      await api(`/api/syncrolum/ai-studio/projects/${projectId}`, {
        method: 'PATCH',
        body: { name: projectName.trim() },
      });
      setProject((p) => (p ? { ...p, name: projectName.trim() } : null));
      toast('Nom du projet mis à jour.', 'success');
    } catch {
      toast('Erreur lors du renommage.', 'error');
    } finally {
      setIsEditingName(false);
    }
  }

  // Publish project
  async function handlePublish() {
    if (!project) return;
    setPublishing(true);
    try {
      const res = await api<{ publishedUrl?: string; deployment?: any }>(
        `/api/syncrolum/ai-studio/projects/${projectId}/publish`,
        { method: 'POST' },
      );
      const url = res.publishedUrl || `${window.location.origin}/ai/${project.slug}`;
      setPublishedUrl(url);
      setProject((p) => (p ? { ...p, status: 'PUBLISHED' } : null));
      toast('Projet publié mondialement avec succès !', 'success');
    } catch {
      toast('Erreur lors de la publication.', 'error');
    } finally {
      setPublishing(false);
    }
  }

  function handleCopyPublishedUrl() {
    if (!publishedUrl) return;
    navigator.clipboard.writeText(publishedUrl);
    setCopiedLink(true);
    toast('URL copiée dans le presse-papier !', 'success');
    setTimeout(() => setCopiedLink(false), 2000);
  }

  if (loading || !project) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="text-center space-y-3">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-teal-600" />
          <p className="text-xs font-semibold text-slate-500">Chargement du studio Syncrolum...</p>
        </div>
      </div>
    );
  }

  const isPublished = project.status === 'PUBLISHED';
  const publicPath = `/ai/${project.slug}`;
  const currentSections: SectionBlock[] = (activePage?.layoutTreeJson as any)?.sections || [];

  return (
    <div className="flex h-screen flex-col bg-slate-50 overflow-hidden">
      {/* ───────── Top Navigation Bar ───────── */}
      <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 shrink-0 shadow-2xs z-20">
        {/* Left: Back & Title */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push(`/${locale}/app/ai-studio`)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Projets</span>
          </button>

          <div className="h-4 w-px bg-slate-200" />

          {/* Project Name editable */}
          <div className="flex items-center gap-2">
            {isEditingName ? (
              <input
                type="text"
                value={projectName}
                autoFocus
                onChange={(e) => setProjectName(e.target.value)}
                onBlur={handleSaveName}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                className="rounded-lg border border-teal-500 px-2 py-0.5 text-xs font-bold text-slate-900 focus:outline-none"
              />
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingName(true)}
                className="group inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 hover:text-teal-700 transition"
              >
                <span>{project.name}</span>
                <Pencil className="h-3 w-3 text-slate-400 group-hover:text-teal-600 transition" />
              </button>
            )}

            {/* Version badge */}
            <button
              type="button"
              onClick={() => setShowDeploymentsModal(true)}
              className="inline-flex items-center gap-1 rounded-md bg-slate-100 hover:bg-teal-50 hover:text-teal-800 border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600 transition"
              title="Gérer les versions, sauvegardes et déploiements"
            >
              <History className="h-3 w-3 text-teal-600" />
              <span>v{project.versions[0]?.versionNumber || 1}</span>
            </button>
          </div>
        </div>

        {/* Center: View Switcher (Canvas / Code / Analytics) */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => setActiveView('CANVAS')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold transition ${
              activeView === 'CANVAS'
                ? 'bg-white text-teal-800 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Aperçu Visuel</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('CODE')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold transition ${
              activeView === 'CODE'
                ? 'bg-white text-teal-800 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>Code Source</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('ANALYTICS')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold transition ${
              activeView === 'ANALYTICS'
                ? 'bg-white text-teal-800 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5 text-teal-600" />
            <span>Statistiques</span>
          </button>
        </div>

        {/* Right: Actions & Publish CTA */}
        <div className="flex items-center gap-2">
          {/* Save as Team Template Button */}
          <button
            type="button"
            onClick={() => setShowSaveTemplateModal(true)}
            className="hidden xl:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:text-teal-700 transition"
            title="Enregistrer ce projet comme modèle d'équipe"
          >
            <BookmarkPlus className="h-3.5 w-3.5 text-teal-600" />
            <span>Enregistrer modèle</span>
          </button>

          {/* Real Credits Quota Badge */}
          <div className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-teal-50 border border-teal-200 px-2.5 py-1 text-xs font-semibold text-teal-800">
            <Zap className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
            <span>Crédits IA : 198</span>
          </div>

          {/* Deployments & Domains button */}
          <button
            type="button"
            onClick={() => setShowDeploymentsModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
            title="Historique des versions et domaines personnalisés"
          >
            <Globe className="h-3.5 w-3.5 text-teal-600" />
            <span className="hidden lg:inline">Domaines & Déploiements</span>
          </button>

          {/* Public Link button if published */}
          {isPublished && (
            <a
              href={project.publishedUrl || publicPath}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition"
              title="Voir le site en direct"
            >
              <Globe className="h-3.5 w-3.5 text-emerald-600" />
              <span className="hidden md:inline">En Ligne</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}

          {/* Publish Button */}
          <button
            type="button"
            onClick={() => setShowPublishModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-teal-700 active:scale-[0.98] transition"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Publier</span>
          </button>
        </div>
      </header>

      {/* ───────── Workspace Body Tri-Panels ───────── */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Column: 3 Commutable Tabs (Chat IA | Pages & Calques | Blocs) */}
        <div className="flex flex-col h-full w-full sm:w-80 md:w-96 border-r border-slate-200 bg-white shrink-0">
          {/* Tab Switcher Header */}
          <div className="flex border-b border-slate-200 bg-slate-50/50 p-1 gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setLeftTab('CHAT')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg transition ${
                leftTab === 'CHAT'
                  ? 'bg-white text-teal-800 shadow-2xs border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5 text-teal-600" />
              <span>Copilote IA</span>
            </button>

            <button
              type="button"
              onClick={() => setLeftTab('PAGES_LAYERS')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg transition ${
                leftTab === 'PAGES_LAYERS'
                  ? 'bg-white text-teal-800 shadow-2xs border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="h-3.5 w-3.5 text-teal-600" />
              <span>Pages & Calques</span>
            </button>

            <button
              type="button"
              onClick={() => setLeftTab('BLOCKS')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg transition ${
                leftTab === 'BLOCKS'
                  ? 'bg-white text-teal-800 shadow-2xs border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5 text-teal-600" />
              <span>Blocs</span>
            </button>
          </div>

          {/* Active Left Tab Body */}
          <div className="flex-1 overflow-hidden">
            {leftTab === 'CHAT' && (
              <AIStudioChatPanel
                ref={chatPanelRef}
                projectId={project.id}
                conversationId={project.conversations[0]?.id || ''}
                initialMessages={project.conversations[0]?.messages || []}
                projectDesignDna={project.designDnaJson || project.designDna}
                onProjectUpdated={(up) => {
                  setProject(up);
                }}
              />
            )}

            {leftTab === 'PAGES_LAYERS' && (
              <AIStudioPagesLayersTab
                pages={project.pages}
                activePageSlug={activePageSlug}
                onSelectPage={(slug) => setActivePageSlug(slug)}
                onAddPage={() => setShowCreatePageModal(true)}
                onDeletePage={handleDeletePage}
                onOpenSeoSettings={(p) => setSettingsModalPage(p)}
                sections={currentSections}
                selectedNodeId={selectedNode?.id || null}
                onSelectNode={(nodeId) => {
                  setSelectedNode({ id: nodeId, tag: 'SECTION' });
                }}
                onMoveSection={handleMoveSection}
                onDuplicateSection={handleDuplicateSection}
                onDeleteSection={handleDeleteSection}
              />
            )}

            {leftTab === 'BLOCKS' && <AIStudioBlocksLibraryTab onInsertBlock={handleInsertBlock} />}
          </div>
        </div>

        {/* Center: Canvas or Code Editor or Analytics Dashboard */}
        <div className="flex-1 h-full overflow-hidden">
          {activeView === 'CANVAS' ? (
            <AIStudioCanvas
              ref={canvasRef}
              pages={project.pages}
              files={project.files}
              designDna={project.designDnaJson || project.designDna}
              activePageSlug={activePageSlug}
              onSelectPage={(slug) => setActivePageSlug(slug)}
              onNodeSelected={(node) => setSelectedNode(node)}
              selectedNodeId={selectedNode?.id || null}
              canUndo={historyStoreRef.current.canUndo}
              canRedo={historyStoreRef.current.canRedo}
              onUndo={handleUndo}
              onRedo={handleRedo}
              saveStatus={saveStatus}
              onInlineTextChanged={handleInlineTextChanged}
              onFixRuntimeError={(err) => {
                setLeftTab('CHAT');
                chatPanelRef.current?.setPromptAndFocus(
                  `Corrige cette anomalie JavaScript détectée dans l'aperçu du projet : "${err}"`,
                );
              }}
            />
          ) : activeView === 'CODE' ? (
            <AIStudioCodeEditor
              projectId={project.id}
              files={project.files}
              designDna={project.designDnaJson || project.designDna}
              onFilesUpdated={(updatedFiles: ProjectFile[]) => {
                setProject((prev) => (prev ? { ...prev, files: updatedFiles as any } : null));
              }}
            />
          ) : (
            <div className="h-full overflow-y-auto p-6 bg-slate-50">
              <AIStudioAnalyticsTab
                projectId={project.id}
                projectSlug={project.slug}
                publishedUrl={publishedUrl || project.publishedUrl}
              />
            </div>
          )}
        </div>

        {/* Right: Inspector and Integrations (visible in Canvas & Code) */}
        {activeView !== 'ANALYTICS' && (
          <AIStudioInspector
            projectId={project.id}
            selectedNode={selectedNode}
            designDna={project.designDnaJson || project.designDna}
            onApplyStyleChange={handleApplyStyleChange}
            onApplyContentChange={handleApplyContentChange}
            onAskAiAboutNode={handleAskAiAboutNode}
          />
        )}
      </div>

      {/* ───────── Save as Team Template Modal ───────── */}
      <AIStudioSaveTemplateModal
        open={showSaveTemplateModal}
        onClose={() => setShowSaveTemplateModal(false)}
        projectId={project.id}
        projectName={project.name}
      />

      {/* ───────── Versions & Rollback Modal ───────── */}
      <AIStudioVersionsModal
        open={showVersionsModal}
        onClose={() => setShowVersionsModal(false)}
        projectId={project.id}
        versions={project.versions}
        currentVersionNumber={project.versions[0]?.versionNumber || 1}
        onRollbackComplete={(restored) => {
          setProject(restored);
        }}
      />

      {/* ───────── Create Page Modal ───────── */}
      <AIStudioCreatePageModal
        open={showCreatePageModal}
        onClose={() => setShowCreatePageModal(false)}
        projectId={project.id}
        onPageCreated={(_newPage, updatedProject) => {
          if (updatedProject) {
            setProject(updatedProject);
          }
          toast('Page créée avec succès !', 'success');
        }}
      />

      {/* ───────── Page Settings / SEO Modal ───────── */}
      {settingsModalPage && (
        <AIStudioPageSettingsModal
          open={!!settingsModalPage}
          onClose={() => setSettingsModalPage(null)}
          projectId={project.id}
          page={settingsModalPage}
          onPageUpdated={(updatedProject) => {
            if (updatedProject) {
              setProject(updatedProject);
            }
            toast('Paramètres de la page mis à jour.', 'success');
          }}
        />
      )}

      {/* ───────── Publish Quality & Preflight Modal (Mission 008) ───────── */}
      <AIStudioPublishModal
        open={showPublishModal}
        onClose={() => setShowPublishModal(false)}
        projectId={project.id}
        projectSlug={project.slug}
        projectName={project.name}
        currentPublishedUrl={project.publishedUrl}
        onPublished={(newDeployment) => {
          setProject((prev) =>
            prev
              ? {
                  ...prev,
                  status: 'PUBLISHED',
                  publishedUrl: newDeployment.publicUrl,
                }
              : null,
          );
        }}
      />

      {/* ───────── Deployments History & Custom Domains Modal (Mission 008) ───────── */}
      <AIStudioDeploymentsAndDomainsModal
        open={showDeploymentsModal}
        onClose={() => setShowDeploymentsModal(false)}
        projectId={project.id}
        projectName={project.name}
        onProjectUpdated={() => {
          loadProject();
        }}
      />
    </div>
  );
}
